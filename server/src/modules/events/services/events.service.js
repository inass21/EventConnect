const eventRepository = require('../repositories/event.repository');
const availabilityProvider = require('../providers/availability.provider');
const eventDetailsProvider = require('../providers/event-details.provider');
const eventsCacheProvider = require('../providers/events-cache.provider');
const { pool } = require('../../../config/db');

const CATEGORIES = [
    'CONFERENCE',
    'WORKSHOP',
    'TRAINING',
    'CULTURAL',
    'SPORT',
    'CONCERT'
];

// Récupérer la liste publique des événements
async function listEvents(filters = {}) {
    const result = await eventRepository.search(filters);

    const items = await Promise.all(
        result.items.map(async (event) => {
            const availableSeats =
                await availabilityProvider.getAvailableSeats(
                    event.id,
                    event.capacity
                );

            return publicEvent(event, availableSeats);
        })
    );

    return {
        items,
        total: result.total,
        page: result.page,
        limit: result.limit
    };
}

function publicEvent(event, availableSeats) {
    return {
        id: Number(event.id),
        organizerId: Number(event.organizer_id),
        title: event.title,
        category: event.category,
        city: event.city,
        eventDate: event.event_date,
        price: Number(event.price),
        capacity: event.capacity,
        status: event.status,
        availableSeats
    };
}

function canManageEvent(event, user) {
    return user.role === 'ADMIN' ||
        String(event.organizer_id) === String(user.id);
}

async function rollback(client, transactionStarted, operation) {
    if (!transactionStarted) {
        return null;
    }

    try {
        await client.query('ROLLBACK');
        return null;
    } catch (error) {
        console.error(`Failed to roll back ${operation}.`, error);
        return error;
    }
}

async function restoreMongoDetails(eventId, details, operation) {
    try {
        await eventDetailsProvider.restoreForEvent(eventId, details);
    } catch (error) {
        console.error(`Failed to compensate MongoDB ${operation}.`, error);
    }
}

async function getEventById(id, user) {
    const event = await eventRepository.findByIdWithOrganizer(id);

    if (!event) {
        return null;
    }

    if (event.status === 'CANCELLED' && (!user || !canManageEvent(event, user))) {
        return null;
    }

    let details = null;
    try {
        details = await eventDetailsProvider.getByEventId(event.id);
    } catch (error) {
        console.error(`Failed to load MongoDB details for event ${id}.`, error);
    }

    const reservedSeats = Number(event.reserved_seats || 0);
    const availableSeats = Math.max(0, Number(event.capacity) - reservedSeats);

    return {
        event: {
            ...publicEvent(event, availableSeats),
            organizerName: event.organizer_name
        },
        details
    };
}

async function listMyEvents(organizerId) {
    const events = await eventRepository.listByOrganizer(organizerId);
    const items = await Promise.all(
        events.map(async (event) => {
            const availableSeats = await availabilityProvider.getAvailableSeats(
                event.id,
                event.capacity
            );

            return publicEvent(event, availableSeats);
        })
    );

    return { items };
}

async function createEvent(user, input) {
    const client = await pool.connect();
    let transactionStarted = false;
    let event;
    let mongoDetailsCreated = false;
    let availableSeats;
    let releaseError;

    try {
        await client.query('BEGIN');
        transactionStarted = true;
        event = await eventRepository.create(
            {
                organizerId: user.id,
                title: input.title,
                category: input.category,
                city: input.city,
                eventDate: input.eventDate,
                price: input.price,
                capacity: input.capacity
            },
            client
        );

        if (Object.prototype.hasOwnProperty.call(input, 'details')) {
            await eventDetailsProvider.createForEvent(event.id, input.details);
            mongoDetailsCreated = true;
        }

        availableSeats = await availabilityProvider.getAvailableSeats(
            event.id,
            event.capacity,
            client
        );
        await client.query('COMMIT');
        transactionStarted = false;
    } catch (error) {
        releaseError = await rollback(
            client,
            transactionStarted,
            'event creation'
        );
        transactionStarted = false;

        if (event && mongoDetailsCreated) {
            await restoreMongoDetails(event.id, null, 'event creation');
        }

        throw error;
    } finally {
        client.release(releaseError || undefined);
    }

    await eventsCacheProvider.invalidateEvents();
    return { event: publicEvent(event, availableSeats) };
}

async function updateEvent(id, user, input) {
    const client = await pool.connect();
    let transactionStarted = false;
    let previousDetails = null;
    let mongoUpdateAttempted = false;
    let updated;
    let availableSeats;
    let releaseError;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        const existing = await eventRepository.findByIdForUpdate(client, id);
        if (!existing) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event update'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return { status: 404, message: 'Événement introuvable.' };
        }

        if (!canManageEvent(existing, user)) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event update'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return { status: 403, message: 'Accès interdit.' };
        }

        if (input.capacity !== undefined) {
            const reservedSeats = await availabilityProvider.getReservedSeats(
                id,
                client
            );

            if (input.capacity < reservedSeats) {
                releaseError = await rollback(
                    client,
                    transactionStarted,
                    'event update'
                );
                transactionStarted = false;
                if (releaseError) {
                    throw releaseError;
                }
                return {
                    status: 409,
                    message: 'La capacité ne peut pas être inférieure aux places réservées.'
                };
            }
        }

        updated = await eventRepository.updateInTransaction(
            client,
            id,
            input
        );

        if (Object.prototype.hasOwnProperty.call(input, 'details')) {
            previousDetails = await eventDetailsProvider.getByEventId(id);
            mongoUpdateAttempted = true;
            await eventDetailsProvider.replaceForEvent(id, input.details);
        }

        availableSeats = await availabilityProvider.getAvailableSeats(
            updated.id,
            updated.capacity,
            client
        );
        await client.query('COMMIT');
        transactionStarted = false;
    } catch (error) {
        const rollbackError = await rollback(
            client,
            transactionStarted,
            'event update'
        );
        transactionStarted = false;
        releaseError = releaseError || rollbackError;

        if (mongoUpdateAttempted) {
            await restoreMongoDetails(id, previousDetails, 'event update');
        }

        throw error;
    } finally {
        client.release(releaseError || undefined);
    }

    await eventsCacheProvider.invalidateEvents();
    return {
        status: 200,
        data: { event: publicEvent(updated, availableSeats) }
    };
}

async function cancelEvent(id, user) {
    const client = await pool.connect();
    let transactionStarted = false;
    let event;
    let availableSeats;
    let releaseError;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        const existing = await eventRepository.findByIdForUpdate(client, id);
        if (!existing) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event cancellation'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return { status: 404, message: 'Événement introuvable.' };
        }

        if (!canManageEvent(existing, user)) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event cancellation'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return { status: 403, message: 'Accès interdit.' };
        }

        event = await eventRepository.setStatus(
            id,
            'CANCELLED',
            client
        );
        availableSeats = await availabilityProvider.getAvailableSeats(
            event.id,
            event.capacity,
            client
        );
        await client.query('COMMIT');
        transactionStarted = false;
    } catch (error) {
        const rollbackError = await rollback(
            client,
            transactionStarted,
            'event cancellation'
        );
        transactionStarted = false;
        releaseError = releaseError || rollbackError;
        throw error;
    } finally {
        client.release(releaseError || undefined);
    }

    await eventsCacheProvider.invalidateEvents();
    return {
        status: 200,
        data: { event: publicEvent(event, availableSeats) }
    };
}

async function deleteEvent(id, user) {
    const client = await pool.connect();
    let transactionStarted = false;
    let previousDetails = null;
    let mongoDeleteAttempted = false;
    let releaseError;

    try {
        await client.query('BEGIN');
        transactionStarted = true;

        const existing = await eventRepository.findByIdForUpdate(client, id);
        if (!existing) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event deletion'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return { status: 404, message: 'Événement introuvable.' };
        }

        if (!canManageEvent(existing, user)) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event deletion'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return { status: 403, message: 'Accès interdit.' };
        }

        if (await eventRepository.hasAnyReservations(id, client)) {
            releaseError = await rollback(
                client,
                transactionStarted,
                'event deletion'
            );
            transactionStarted = false;
            if (releaseError) {
                throw releaseError;
            }
            return {
                status: 409,
                message: 'Un événement avec des réservations ne peut pas être supprimé.'
            };
        }

        previousDetails = await eventDetailsProvider.getByEventId(id);
        mongoDeleteAttempted = true;
        await eventDetailsProvider.removeForEvent(id);
        await eventRepository.deleteInTransaction(client, id);
        await client.query('COMMIT');
        transactionStarted = false;
    } catch (error) {
        const rollbackError = await rollback(
            client,
            transactionStarted,
            'event deletion'
        );
        transactionStarted = false;
        releaseError = releaseError || rollbackError;

        if (mongoDeleteAttempted) {
            await restoreMongoDetails(id, previousDetails, 'event deletion');
        }

        throw error;
    } finally {
        client.release(releaseError || undefined);
    }

    await eventsCacheProvider.invalidateEvents();
    return { status: 200, data: { deleted: true } };
}

// Récupérer les catégories disponibles
function listCategories() {
    return CATEGORIES;
}

module.exports = {
    listEvents,
    listCategories,
    getEventById,
    listMyEvents,
    createEvent,
    updateEvent,
    cancelEvent,
    deleteEvent
};
