const express = require('express');
const router = express.Router();

const eventsController = require('../controllers/events.controller');
const {
    authenticateMockUser,
    optionalMockUser,
    requireMockRole
} = require('../middlewares/authMock.middleware');
const {
    validateSearchQuery,
    validateEventId,
    validateCreateEvent,
    validateUpdateEvent
} = require('./events.validation');

router.get('/categories', eventsController.getCategories);
router.get(
    '/mine',
    authenticateMockUser,
    requireMockRole('ORGANIZER'),
    eventsController.getMyEvents
);
router.post(
    '/',
    authenticateMockUser,
    requireMockRole('ORGANIZER', 'ADMIN'),
    validateCreateEvent,
    eventsController.createEvent
);
router.get('/', validateSearchQuery, eventsController.getEvents);
router.get(
    '/:id',
    optionalMockUser,
    validateEventId,
    eventsController.getEvent
);
router.put(
    '/:id',
    authenticateMockUser,
    requireMockRole('ORGANIZER', 'ADMIN'),
    validateEventId,
    validateUpdateEvent,
    eventsController.updateEvent
);
router.patch(
    '/:id/cancel',
    authenticateMockUser,
    requireMockRole('ORGANIZER', 'ADMIN'),
    validateEventId,
    eventsController.cancelEvent
);
router.delete(
    '/:id',
    authenticateMockUser,
    requireMockRole('ORGANIZER', 'ADMIN'),
    validateEventId,
    eventsController.deleteEvent
);

module.exports = router;
