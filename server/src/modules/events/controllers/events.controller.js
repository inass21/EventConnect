
const eventService = require('../services/events.service');

function sendOperationResult(res, result) {
    if (result.status !== 200) {
        return res.status(result.status).json({
            success: false,
            message: result.message
        });
    }

    return res.status(200).json({
        success: true,
        data: result.data
    });
}

// GET /api/events
async function getEvents(req, res, next) {
    try {
        const result = await eventService.listEvents(req.validatedQuery);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        next(error);
    }
}

// GET /api/events/:id
async function getEvent(req, res, next) {
    try {
        const result = await eventService.getEventById(
            req.validatedParams.id,
            req.user
        );

        if (!result) {
            return res.status(404).json({
                success: false,
                message: 'Événement introuvable.'
            });
        }

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
}

// GET /api/events/mine
async function getMyEvents(req, res, next) {
    try {
        const result = await eventService.listMyEvents(req.user.id);

        return res.status(200).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
}

// POST /api/events
async function createEvent(req, res, next) {
    try {
        const result = await eventService.createEvent(
            req.user,
            req.validatedBody
        );

        return res.status(201).json({
            success: true,
            data: result
        });
    } catch (error) {
        return next(error);
    }
}

// PUT /api/events/:id
async function updateEvent(req, res, next) {
    try {
        const result = await eventService.updateEvent(
            req.validatedParams.id,
            req.user,
            req.validatedBody
        );

        return sendOperationResult(res, result);
    } catch (error) {
        return next(error);
    }
}

// PATCH /api/events/:id/cancel
async function cancelEvent(req, res, next) {
    try {
        const result = await eventService.cancelEvent(
            req.validatedParams.id,
            req.user
        );

        return sendOperationResult(res, result);
    } catch (error) {
        return next(error);
    }
}

// DELETE /api/events/:id
async function deleteEvent(req, res, next) {
    try {
        const result = await eventService.deleteEvent(
            req.validatedParams.id,
            req.user
        );

        return sendOperationResult(res, result);
    } catch (error) {
        return next(error);
    }
}

// GET /api/events/categories
function getCategories(req, res) {
    return res.status(200).json({
        success: true,
        data: {
            categories: eventService.listCategories()
        }
    });
}

module.exports = {
    getEvents,
    getCategories,
    getEvent,
    getMyEvents,
    createEvent,
    updateEvent,
    cancelEvent,
    deleteEvent
};
