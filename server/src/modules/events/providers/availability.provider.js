// Nombre de places reservees
async function getReservedSeats() {
    return 0;
}

// Nombre de places disponibles
async function getAvailableSeats(eventId, capacity) {
    const reservedSeats = await getReservedSeats(eventId);

    return Math.max(0, capacity - reservedSeats);
}

module.exports = {
    getReservedSeats,
    getAvailableSeats
};
