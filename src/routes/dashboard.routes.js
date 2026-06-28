const router = require('express').Router();
const dashboardController = require('../controllers/dashboard.controller');
const { protect, authorize } = require('../middlewares/auth');

router.get('/stats', protect, authorize('admin'), dashboardController.getStats);

module.exports = router;
