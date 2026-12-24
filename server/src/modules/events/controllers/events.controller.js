
const eventService = require('../services/events.service');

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
    getCategories
};
