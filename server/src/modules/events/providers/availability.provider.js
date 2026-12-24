const { pool } = require('../../../config/db');

// Nombre de places reservees
async function getReservedSeats(eventId, queryable = pool) {
    const result = await queryable.query(
        `SELECT COALESCE(reserved_seats, 0) AS reserved_seats
         FROM v_event_seats
         WHERE event_id = $1`,
        [eventId]
    );

    return Number(result.rows[0]?.reserved_seats || 0);
}

// Nombre de places disponibles
async function getAvailableSeats(eventId, capacity, queryable = pool) {
    const reservedSeats = await getReservedSeats(eventId, queryable);

    return Math.max(0, Number(capacity) - reservedSeats);
}

module.exports = {
    getReservedSeats,
    getAvailableSeats
};
