const router = require('express').Router();

router.use('/auth', require('./auth.routes'));
router.use('/brands', require('./brand.routes'));
router.use('/bike-types', require('./bikeType.routes'));
router.use('/bike-models', require('./bikeModel.routes'));
router.use('/recommendations', require('./recommendation.routes'));
router.use('/dashboard', require('./dashboard.routes'));

module.exports = router;
