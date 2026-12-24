const Joi = require('joi');
const eventService = require('../services/events.service');

const categories = eventService.listCategories();

const searchQuerySchema = Joi.object({
    q: Joi.string().trim().max(100),
    category: Joi.string().valid(...categories),
    city: Joi.string().trim().max(60),
    date: Joi.string().isoDate(),
    page: Joi.number().integer().min(1).default(1),
    limit: Joi.number().integer().min(1).max(50).default(10)
});

const eventFields = {
    title: Joi.string().trim().max(100),
    category: Joi.string().valid(...categories),
    city: Joi.string().trim().max(60),
    eventDate: Joi.string().isoDate(),
    price: Joi.number().precision(2).min(0).max(999999.99),
    capacity: Joi.number().integer().min(1).max(2147483647)
};

const createEventSchema = Joi.object({
    ...eventFields,
    title: eventFields.title.required(),
    category: eventFields.category.required(),
    city: eventFields.city.required(),
    eventDate: eventFields.eventDate.required(),
    price: eventFields.price.required(),
    capacity: eventFields.capacity.required(),
    details: Joi.object().unknown(true)
});

const updateEventSchema = Joi.object({
    ...eventFields,
    details: Joi.object().unknown(true)
}).min(1);

const eventIdSchema = Joi.object({
    id: Joi.string()
        .pattern(/^[1-9]\d{0,18}$/)
        .custom((id, helpers) => {
            if (id.length === 19 && id > '9223372036854775807') {
                return helpers.error('any.invalid');
            }

            return id;
        })
        .required()
});

function sendValidationError(res, error) {
    return res.status(400).json({
        success: false,
        message: 'Données de requête invalides.',
        fields: error.details.map(({ path, message }) => ({
            field: path.join('.'),
            message
        }))
    });
}

function validate(schema, source, target) {
    return function validationMiddleware(req, res, next) {
        const { error, value } = schema.validate(req[source], {
            abortEarly: false
        });

        if (error) {
            return sendValidationError(res, error);
        }

        req[target] = value;
        return next();
    };
}

function validateSearchQuery(req, res, next) {
    const { error, value } = searchQuerySchema.validate(req.query, {
        abortEarly: false
    });

    if (error) {
        return sendValidationError(res, error);
    }

    req.validatedQuery = value;
    return next();
}

function validateEventId(req, res, next) {
    const { error, value } = eventIdSchema.validate(req.params, {
        abortEarly: false
    });

    if (error) {
        return sendValidationError(res, error);
    }

    req.validatedParams = value;
    return next();
}

module.exports = {
    validateSearchQuery,
    validateEventId,
    validateCreateEvent: validate(createEventSchema, 'body', 'validatedBody'),
    validateUpdateEvent: validate(updateEventSchema, 'body', 'validatedBody')
};
