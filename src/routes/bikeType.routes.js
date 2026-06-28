const router = require('express').Router();
const bikeTypeController = require('../controllers/bikeType.controller');
const validate = require('../middlewares/validate');
const { protect, authorize } = require('../middlewares/auth');
const { bikeTypeSchema, updateBikeTypeSchema } = require('../validators/bikeType.validator');

router.get('/', bikeTypeController.listBikeTypes);
router.get('/:id', bikeTypeController.getBikeType);
router.post('/', protect, authorize('admin'), validate(bikeTypeSchema), bikeTypeController.createBikeType);
router.put('/:id', protect, authorize('admin'), validate(updateBikeTypeSchema), bikeTypeController.updateBikeType);
router.delete('/:id', protect, authorize('admin'), bikeTypeController.deleteBikeType);

module.exports = router;
