const express = require('express');
const router = express.Router();

const eventsController = require('../controllers/events.controller');
const { validateSearchQuery } = require('./events.validation');

router.get('/categories', eventsController.getCategories);
router.get('/', validateSearchQuery, eventsController.getEvents);

module.exports = router;
