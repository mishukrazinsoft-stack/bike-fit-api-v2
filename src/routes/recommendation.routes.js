const router = require('express').Router();
const recommendationController = require('../controllers/recommendation.controller');
const validate = require('../middlewares/validate');
const { protect, authorize, optionalAuth } = require('../middlewares/auth');
const { recommendationSchema, compareRecommendationSchema } = require('../validators/recommendation.validator');

router.post('/calculate', optionalAuth, validate(recommendationSchema), recommendationController.calculate);
router.post('/compare', optionalAuth, validate(compareRecommendationSchema), recommendationController.compare);
router.get('/', protect, authorize('admin'), recommendationController.listAllRecommendations);
router.get('/my/history', protect, recommendationController.listMyRecommendations);
router.get('/:id', recommendationController.getRecommendation);

module.exports = router;
