const BikeType = require('../models/BikeType');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const listBikeTypes = asyncHandler(async (req, res) => {
  const query = {};
  if (req.query.family) query.family = req.query.family;
  if (req.query.isActive !== undefined) query.isActive = req.query.isActive === 'true';

  const bikeTypes = await BikeType.find(query).sort({ family: 1, name: 1 });
  return sendSuccess(res, 200, 'Bike types fetched successfully.', bikeTypes);
});

const getBikeType = asyncHandler(async (req, res, next) => {
  const bikeType = await BikeType.findById(req.params.id);
  if (!bikeType) return next(new ApiError(404, 'Bike type not found.'));
  return sendSuccess(res, 200, 'Bike type fetched successfully.', bikeType);
});

const createBikeType = asyncHandler(async (req, res) => {
  const bikeType = await BikeType.create(req.body);
  return sendSuccess(res, 201, 'Bike type created successfully.', bikeType);
});

const updateBikeType = asyncHandler(async (req, res, next) => {
  const bikeType = await BikeType.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!bikeType) return next(new ApiError(404, 'Bike type not found.'));
  return sendSuccess(res, 200, 'Bike type updated successfully.', bikeType);
});

const deleteBikeType = asyncHandler(async (req, res, next) => {
  const bikeType = await BikeType.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true, runValidators: true }
  );
  if (!bikeType) return next(new ApiError(404, 'Bike type not found.'));
  return sendSuccess(res, 200, 'Bike type deactivated successfully.', bikeType);
});

module.exports = {
  listBikeTypes,
  getBikeType,
  createBikeType,
  updateBikeType,
  deleteBikeType,
};
