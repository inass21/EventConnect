const { pool } = require('../config/db');

async function expireReservations() {
  const result = await pool.query("UPDATE reservations SET status='EXPIRED', updated_at=NOW() WHERE status='PENDING' AND expires_at <= NOW()");
  return result.rowCount;
}

function startExpirationJob() {
  const timer = setInterval(() => expireReservations().catch((error) => console.error('Reservation expiration failed', error)), 60_000);
  timer.unref();
  return timer;
}
module.exports = { expireReservations, startExpirationJob };
