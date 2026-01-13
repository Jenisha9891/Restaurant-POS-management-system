const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const customerController = require('../controllers/customerController');

// All routes require authentication
router.use(auth);

// Get all available tables
router.get('/tables', customerController.getTables);

// Get menu items
router.get('/menu', customerController.getMenu);

// Create reservation
router.post('/reservations', customerController.createReservation);

// Get user's reservations
router.get('/reservations', customerController.getMyReservations);

// Cancel reservation
router.put('/reservations/:id/cancel', customerController.cancelReservation);

module.exports = router;