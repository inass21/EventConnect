const express = require('express');
const { pool } = require('../../config/db');
const { requireAuth, requireRole } = require('../../middlewares/requireAuth');
const router = express.Router();

const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const fail = (res, status, message) => res.status(status).json({ success: false, message });
const publicReservation = (row, event) => ({
  id: row.id, eventId: row.event_id, participantId: row.participant_id, quantity: row.quantity,
  unitPrice: Number(row.unit_price), totalAmount: Number(row.total_amount), status: row.status,
  createdAt: row.created_at, expiresAt: row.expires_at, ...(event ? { event } : {})
});

router.post('/', requireAuth, requireRole('PARTICIPANT'), async (req, res, next) => {
  const { eventId, quantity } = req.body || {};
  if (!eventId || !Number.isInteger(quantity) || quantity < 1 || quantity > 5) return fail(res, 400, 'eventId et une quantité entière de 1 à 5 sont requis.');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // The event row is the common lock so concurrent bookings serialize per event.
    const eventResult = await client.query('SELECT id, organizer_id, title, category, city, event_date, price, capacity, status FROM events WHERE id = $1 FOR UPDATE', [eventId]);
    if (!eventResult.rowCount) { await client.query('ROLLBACK'); return fail(res, 404, 'Événement introuvable.'); }
    const event = eventResult.rows[0];
    if (event.status !== 'PUBLISHED') { await client.query('ROLLBACK'); return fail(res, 409, 'Cet événement n’est pas disponible.'); }
    await client.query("UPDATE reservations SET status='EXPIRED' WHERE event_id=$1 AND status='PENDING' AND expires_at <= NOW()", [eventId]);
    const active = await client.query("SELECT COALESCE(SUM(quantity),0)::int AS occupied FROM reservations WHERE event_id=$1 AND status IN ('PENDING','CONFIRMED')", [eventId]);
    if (Number(event.capacity) - active.rows[0].occupied < quantity) { await client.query('ROLLBACK'); return fail(res, 409, 'Il ne reste pas assez de places.'); }
    const duplicate = await client.query("SELECT id FROM reservations WHERE event_id=$1 AND participant_id=$2 AND status IN ('PENDING','CONFIRMED') LIMIT 1", [eventId, req.user.id]);
    if (duplicate.rowCount) { await client.query('ROLLBACK'); return fail(res, 409, 'Vous avez déjà une réservation active pour cet événement.'); }
    const unitPrice = Number(event.price);
    const status = unitPrice === 0 ? 'CONFIRMED' : 'PENDING';
    const inserted = await client.query('INSERT INTO reservations(event_id, participant_id, quantity, unit_price, total_amount, status, expires_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *', [eventId, req.user.id, quantity, unitPrice, unitPrice * quantity, status, unitPrice === 0 ? null : new Date(Date.now() + 15 * 60 * 1000)]);
    await client.query('COMMIT');
    return ok(res, publicReservation(inserted.rows[0], { id: event.id, organizerId: event.organizer_id, title: event.title, category: event.category, city: event.city, eventDate: event.event_date, price: unitPrice, capacity: event.capacity, status: event.status, availableSeats: Number(event.capacity) - active.rows[0].occupied - quantity }), 201);
  } catch (error) { await client.query('ROLLBACK'); next(error); } finally { client.release(); }
});

router.get('/me', requireAuth, requireRole('PARTICIPANT'), async (req, res, next) => {
  try { const result = await pool.query("SELECT r.*, json_build_object('id',e.id,'organizerId',e.organizer_id,'title',e.title,'category',e.category,'city',e.city,'eventDate',e.event_date,'price',e.price,'capacity',e.capacity,'status',e.status) AS event FROM reservations r JOIN events e ON e.id=r.event_id WHERE r.participant_id=$1 ORDER BY r.created_at DESC", [req.user.id]); return ok(res, result.rows.map((r) => publicReservation(r, r.event))); } catch (error) { next(error); }
});

router.get('/:id/reservations', requireAuth, requireRole('ORGANIZER'), async (req, res, next) => {
  try {
    const event = await pool.query('SELECT id FROM events WHERE id=$1 AND organizer_id=$2', [req.params.id, req.user.id]);
    if (!event.rowCount) return fail(res, 404, 'Événement introuvable.');
    const result = await pool.query("SELECT id,event_id,participant_id,quantity,unit_price,total_amount,status,created_at,expires_at FROM reservations WHERE event_id=$1 ORDER BY created_at DESC", [req.params.id]);
    return ok(res, result.rows.map((row) => publicReservation(row)));
  } catch (error) { next(error); }
});

router.get('/:id', requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query("SELECT r.*, json_build_object('id',e.id,'organizerId',e.organizer_id,'title',e.title,'category',e.category,'city',e.city,'eventDate',e.event_date,'price',e.price,'capacity',e.capacity,'status',e.status) AS event FROM reservations r JOIN events e ON e.id=r.event_id WHERE r.id=$1", [req.params.id]);
    if (!result.rowCount) return fail(res, 404, 'Réservation introuvable.');
    const row = result.rows[0];
    if (row.participant_id !== req.user.id && !(req.user.role === 'ORGANIZER' && row.event.organizerId === req.user.id)) return fail(res, 403, 'Accès interdit.');
    return ok(res, publicReservation(row, row.event));
  } catch (error) { next(error); }
});

router.patch('/:id/cancel', requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query("UPDATE reservations SET status='CANCELLED', updated_at=NOW() WHERE id=$1 AND participant_id=$2 AND status IN ('PENDING','CONFIRMED') RETURNING *", [req.params.id, req.user.id]);
    if (!result.rowCount) return fail(res, 409, 'Réservation introuvable ou déjà terminée.');
    return ok(res, publicReservation(result.rows[0]));
  } catch (error) { next(error); }
});
module.exports = router;
