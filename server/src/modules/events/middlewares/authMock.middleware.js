const { pool } = require('../../../config/db');

function isValidUserId(userId) {
    return /^[1-9]\d{0,18}$/.test(userId) &&
        (userId.length < 19 || userId <= '9223372036854775807');
}

function loadMockUser(optional) {
    return async function mockUserMiddleware(req, res, next) {
        const userId = req.get('X-Mock-User');

        if (!userId) {
            if (optional) {
                return next();
            }

            return res.status(401).json({
                success: false,
                message: 'Authentification requise.'
            });
        }

        if (process.env.NODE_ENV === 'production') {
            return res.status(403).json({
                success: false,
                message: 'L’authentification MOCK est désactivée en production.'
            });
        }

        if (!isValidUserId(userId)) {
            return res.status(401).json({
                success: false,
                message: 'Identifiant utilisateur invalide.'
            });
        }

        try {
            const result = await pool.query(
                `SELECT id, role
                 FROM users
                 WHERE id = $1 AND is_active = true`,
                [userId]
            );

            if (!result.rowCount) {
                return res.status(401).json({
                    success: false,
                    message: 'Utilisateur introuvable ou désactivé.'
                });
            }

            req.user = result.rows[0];
            return next();
        } catch (error) {
            return next(error);
        }
    };
}

function requireMockRole(...roles) {
    return function mockRoleMiddleware(req, res, next) {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: 'Authentification requise.'
            });
        }

        if (!roles.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: 'Accès interdit.'
            });
        }

        return next();
    };
}

module.exports = {
    authenticateMockUser: loadMockUser(false),
    optionalMockUser: loadMockUser(true),
    requireMockRole
};
