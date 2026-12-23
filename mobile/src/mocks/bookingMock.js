export const demoEvent = {
  id: 'e1', organizerId: 'u2', title: 'Tech Meetup Casablanca', category: 'Technology', city: 'Casablanca',
  eventDate: '2027-03-15T10:00:00.000Z', price: 50, capacity: 100, status: 'PUBLISHED', availableSeats: 24,
  description: 'Une rencontre autour des nouvelles technologies et de l’innovation.'
};
export const demoReservation = {
  id: 'r1', eventId: 'e1', participantId: 'u1', quantity: 2, unitPrice: 50, totalAmount: 100,
  status: 'PENDING', createdAt: new Date().toISOString(), expiresAt: new Date(Date.now() + 15 * 60000).toISOString(), event: demoEvent
};
export const demoReservations = [demoReservation];
