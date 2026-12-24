const { MongoClient } = require('mongodb');

let clientPromise;
let collectionPromise;

async function getCollection() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error('MONGODB_URI is not configured.');
    }

    if (!clientPromise) {
        const client = new MongoClient(uri, {
            serverSelectionTimeoutMS: 5000
        });
        clientPromise = client.connect().catch((error) => {
            clientPromise = undefined;
            throw error;
        });
    }

    if (!collectionPromise) {
        collectionPromise = clientPromise
            .then(async (client) => {
                const collection = client
                    .db(process.env.MONGO_DB || 'eventconnect')
                    .collection('event_details');

                await collection.createIndex(
                    { eventId: 1 },
                    { unique: true, name: 'event_details_event_id_unique' }
                );

                return collection;
            })
            .catch((error) => {
                collectionPromise = undefined;
                throw error;
            });
    }

    return collectionPromise;
}

function normalizeEventId(eventId) {
    const id = String(eventId);

    if (!/^[1-9]\d*$/.test(id)) {
        throw new Error('Invalid event ID for MongoDB event details.');
    }

    const numericId = Number(id);
    return Number.isSafeInteger(numericId) ? numericId : id;
}

function eventIdFilter(eventId) {
    return { eventId: normalizeEventId(eventId) };
}

function publicDetails(document) {
    if (!document) {
        return null;
    }

    const { _id, eventId, ...details } = document;
    return details;
}

function cleanDetails(details) {
    const result = { ...details };
    delete result._id;
    delete result.eventId;
    return result;
}

async function getByEventId(eventId) {
    const collection = await getCollection();
    const document = await collection.findOne(eventIdFilter(eventId));

    return publicDetails(document);
}

async function createForEvent(eventId, details) {
    const collection = await getCollection();
    await collection.insertOne({
        ...cleanDetails(details),
        eventId: normalizeEventId(eventId)
    });
}

async function replaceForEvent(eventId, details) {
    const collection = await getCollection();
    await collection.replaceOne(
        eventIdFilter(eventId),
        {
            ...cleanDetails(details),
            eventId: normalizeEventId(eventId)
        },
        { upsert: true }
    );
}

async function removeForEvent(eventId) {
    const collection = await getCollection();
    await collection.deleteOne(eventIdFilter(eventId));
}

async function restoreForEvent(eventId, details) {
    if (details === null) {
        return removeForEvent(eventId);
    }

    return replaceForEvent(eventId, details);
}

module.exports = {
    getByEventId,
    createForEvent,
    replaceForEvent,
    removeForEvent,
    restoreForEvent
};
