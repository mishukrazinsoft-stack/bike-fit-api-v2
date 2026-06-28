const router = require('express').Router();
const bikeModelController = require('../controllers/bikeModel.controller');
const validate = require('../middlewares/validate');
const { protect, authorize } = require('../middlewares/auth');
const { bikeModelSchema, updateBikeModelSchema } = require('../validators/bikeModel.validator');

router.get('/', bikeModelController.listBikeModels);
router.get('/:id', bikeModelController.getBikeModel);
router.post('/', protect, authorize('admin'), validate(bikeModelSchema), bikeModelController.createBikeModel);
router.put('/:id', protect, authorize('admin'), validate(updateBikeModelSchema), bikeModelController.updateBikeModel);
router.delete('/:id', protect, authorize('admin'), bikeModelController.deleteBikeModel);

module.exports = router;
