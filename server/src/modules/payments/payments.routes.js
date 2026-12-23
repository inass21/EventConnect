const crypto = require('crypto');
const express = require('express');
const { pool } = require('../../config/db');
const { requireAuth, requireRole } = require('../../middlewares/requireAuth');
const router = express.Router();
const ok = (res, data, status = 200) => res.status(status).json({ success: true, data });
const fail = (res, status, message) => res.status(status).json({ success: false, message });

router.post('/checkout', requireAuth, requireRole('PARTICIPANT'), async (req, res, next) => {
  const { reservationId } = req.body || {};
  if (!reservationId) return fail(res, 400, 'reservationId est requis.');
  try {
    const reservation = await pool.query("SELECT * FROM reservations WHERE id=$1 AND participant_id=$2 AND status='PENDING' AND expires_at > NOW()", [reservationId, req.user.id]);
    if (!reservation.rowCount) return fail(res, 404, 'Réservation payable introuvable ou expirée.');
    const payment = await pool.query("INSERT INTO payments(reservation_id, provider, provider_reference, amount, status, idempotency_key) VALUES ($1,'sandbox',$2,$3,'PENDING',$4) ON CONFLICT (idempotency_key) DO UPDATE SET idempotency_key=EXCLUDED.idempotency_key RETURNING *", [reservationId, `ec-${reservationId}`, reservation.rows[0].total_amount, `checkout-${reservationId}`]);
    const checkoutUrl = process.env.SANDBOX_CHECKOUT_BASE_URL ? `${process.env.SANDBOX_CHECKOUT_BASE_URL}?reference=${encodeURIComponent(payment.rows[0].provider_reference)}` : `https://sandbox.example.test/checkout?reference=${encodeURIComponent(payment.rows[0].provider_reference)}`;
    return ok(res, { checkoutUrl, paymentId: payment.rows[0].id });
  } catch (error) { next(error); }
});

// Configure express.raw for this route before express.json so the signature uses exact bytes.
router.post('/webhook', async (req, res, next) => {
  try {
    const secret = process.env.PAYMENT_WEBHOOK_SECRET;
    const signature = req.get('x-payment-signature');
    if (!secret || !signature || !Buffer.isBuffer(req.rawBody)) return fail(res, 401, 'Signature de paiement manquante ou configuration incomplète.');
    const expected = crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex');
    const a = Buffer.from(signature); const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return fail(res, 401, 'Signature de paiement invalide.');
    const payload = req.body;
    if (!payload || !['paid', 'failed'].includes(payload.status) || !payload.reference || !Number.isFinite(Number(payload.amount))) return fail(res, 400, 'Invalid payment webhook payload.');
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const payment = await client.query('SELECT * FROM payments WHERE provider_reference=$1 FOR UPDATE', [payload.reference]);
      if (!payment.rowCount) { await client.query('ROLLBACK'); return fail(res, 404, 'Paiement introuvable.'); }
      const item = payment.rows[0];
      if (Number(payload.amount) !== Number(item.amount)) { await client.query('ROLLBACK'); return fail(res, 400, 'Montant de paiement invalide.'); }
      if (item.status !== 'CONFIRMED') {
        await client.query("UPDATE payments SET status=$2, updated_at=NOW() WHERE id=$1", [item.id, payload.status === 'paid' ? 'CONFIRMED' : 'FAILED']);
        if (payload.status === 'paid') {
          const confirmed = await client.query("UPDATE reservations SET status='CONFIRMED', updated_at=NOW() WHERE id=$1 AND status='PENDING' AND expires_at > NOW()", [item.reservation_id]);
          if (!confirmed.rowCount) { await client.query('ROLLBACK'); return fail(res, 409, 'Reservation has expired or is no longer payable.'); }
        }
      }
      await client.query('COMMIT'); return ok(res, { received: true });
    } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  } catch (error) { if (error instanceof SyntaxError) return fail(res, 400, 'Corps webhook invalide.'); next(error); }
});
module.exports = router;
