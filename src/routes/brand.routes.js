const router = require('express').Router();
const brandController = require('../controllers/brand.controller');
const validate = require('../middlewares/validate');
const { protect, authorize } = require('../middlewares/auth');
const { brandSchema, updateBrandSchema } = require('../validators/brand.validator');

router.get('/', brandController.listBrands);
router.get('/:id', brandController.getBrand);
router.post('/', protect, authorize('admin'), validate(brandSchema), brandController.createBrand);
router.put('/:id', protect, authorize('admin'), validate(updateBrandSchema), brandController.updateBrand);
router.delete('/:id', protect, authorize('admin'), brandController.deleteBrand);

module.exports = router;
