const Brand = require('../models/Brand');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listBrands = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.isActive !== undefined) query.isActive = req.query.isActive === 'true';
  if (req.query.search) query.name = { $regex: req.query.search, $options: 'i' };

  const brands = await Brand.find(query).sort({ name: 1 });
  return sendSuccess(res, 200, 'Brands fetched successfully.', brands);
});

const getBrand = asyncHandler(async (req, res, next) => {
  const brand = await Brand.findById(req.params.id);
  if (!brand) return next(new ApiError(404, 'Brand not found.'));
  return sendSuccess(res, 200, 'Brand fetched successfully.', brand);
});

const createBrand = asyncHandler(async (req, res) => {
  const brand = await Brand.create(req.body);
  return sendSuccess(res, 201, 'Brand created successfully.', brand);
});

const updateBrand = asyncHandler(async (req, res, next) => {
  const brand = await Brand.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!brand) return next(new ApiError(404, 'Brand not found.'));
  return sendSuccess(res, 200, 'Brand updated successfully.', brand);
});

const deleteBrand = asyncHandler(async (req, res, next) => {
  const brand = await Brand.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true, runValidators: true }
  );
  if (!brand) return next(new ApiError(404, 'Brand not found.'));
  return sendSuccess(res, 200, 'Brand deactivated successfully.', brand);
});

module.exports = {
  listBrands,
  getBrand,
  createBrand,
  updateBrand,
  deleteBrand,
};
