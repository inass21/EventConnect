const eventRepository = require('../repositories/event.repository');
const availabilityProvider = require('../providers/availability.provider');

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
        })
    );

    return {
        items,
        total: result.total,
        page: result.page,
        limit: result.limit
    };
}

// Récupérer les catégories disponibles
function listCategories() {
    return CATEGORIES;
}

module.exports = {
    listEvents,
    listCategories
};
