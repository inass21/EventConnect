// Aya's authMiddleware should replace this adapter during team integration.
// It deliberately trusts only the verified req.user populated upstream.
function requireAuth(req, res, next) {
  if (!req.user?.id || !req.user?.role) return res.status(401).json({ success: false, message: 'Authentification requise.' });
  next();
}
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ success: false, message: 'Authentification requise.' });
    if (!roles.includes(req.user.role)) return res.status(403).json({ success: false, message: 'Accès interdit.' });
    next();
  };
}
module.exports = { requireAuth, requireRole };
