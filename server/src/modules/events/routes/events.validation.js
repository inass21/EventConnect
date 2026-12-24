const Joi = require('joi');
const eventService = require('../services/events.service');

const searchQuerySchema = Joi.object({
    q: Joi.string().trim().max(100),
    category: Joi.string().valid(...eventService.listCategories()),
    city: Joi.string().trim().max(60),
    date: Joi.string().isoDate(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10)
});

function validateSearchQuery(req, res, next) {
    const { error, value } = searchQuerySchema.validate(req.query, {
        abortEarly: false
    });

    if (error) {
        return res.status(400).json({
            success: false,
            message: 'Paramètres de recherche invalides.',
            fields: error.details.map(({ path, message }) => ({
                field: path.join('.'),
                message
            }))
        });
    }

    req.validatedQuery = value;
    return next();
}

module.exports = {
    validateSearchQuery
};
