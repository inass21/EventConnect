import { demoReservations, demoEvent } from '../../../mocks/bookingMock';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const useMocks = !API_URL || process.env.EXPO_PUBLIC_USE_MOCKS === 'true';
let localReservations = [...demoReservations];

async function request(path, options = {}) {
  const { token, headers, ...fetchOptions } = options;
  const response = await fetch(`${API_URL}${path}`, { ...fetchOptions, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers } });
  const body = await response.json();
  if (!response.ok || body.success === false) { const error = new Error(body.message || 'Une erreur est survenue.'); error.status = response.status; throw error; }
  return body.data;
}
export const reservationsApi = {
  async create({ eventId, quantity, token }) {
    if (useMocks) {
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > 5) throw Object.assign(new Error('Choisissez entre 1 et 5 places.'), { status: 400 });
      if (eventId !== demoEvent.id) throw Object.assign(new Error('Event not found.'), { status: 404 });
      if (demoEvent.status !== 'PUBLISHED' || quantity > demoEvent.availableSeats) throw Object.assign(new Error('Il ne reste pas assez de places.'), { status: 409 });
      const item = { id: `r${Date.now()}`, eventId, participantId: 'u1', quantity, unitPrice: demoEvent.price, totalAmount: demoEvent.price * quantity, status: demoEvent.price === 0 ? 'CONFIRMED' : 'PENDING', createdAt: new Date().toISOString(), expiresAt: demoEvent.price === 0 ? null : new Date(Date.now() + 15 * 60000).toISOString(), event: demoEvent };
      localReservations = [item, ...localReservations]; return item;
    }
    return request('/api/reservations', { method: 'POST', body: JSON.stringify({ eventId, quantity }), token });
  },
  async mine(token) { return useMocks ? localReservations : request('/api/reservations/me', { token }); },
  async get(id, token) { return useMocks ? localReservations.find((r) => r.id === id) : request(`/api/reservations/${id}`, { token }); },
  async cancel(id, token) {
    if (useMocks) { localReservations = localReservations.map((r) => r.id === id ? { ...r, status: 'CANCELLED' } : r); return localReservations.find((r) => r.id === id); }
    return request(`/api/reservations/${id}/cancel`, { method: 'PATCH', token });
  },
  async checkout(reservationId, token) {
    if (useMocks) return { checkoutUrl: `https://sandbox.example.test/checkout/${reservationId}`, paymentId: `p-${reservationId}` };
    return request('/api/payments/checkout', { method: 'POST', body: JSON.stringify({ reservationId }), token });
  },
  async forOrganizerEvent(eventId, token) { return useMocks ? localReservations.filter((r) => r.eventId === eventId) : request(`/api/organizer/events/${eventId}/reservations`, { token }); }
};
