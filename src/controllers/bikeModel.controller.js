const Brand = require('../models/Brand');
const BikeModel = require('../models/BikeModel');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { normalizeFamily, normalizeDiscipline } = require('../services/recommendation.service');

const buildBikeModelQuery = async (queryParams) => {
  const query = {};

  if (queryParams.isActive !== undefined) query.isActive = queryParams.isActive === 'true';
  else query.isActive = true;

  if (queryParams.brandId) query.brand = queryParams.brandId;
  if (!queryParams.brandId && queryParams.brandSlug) {
    const brand = await Brand.findOne({ slug: queryParams.brandSlug });
    if (!brand) throw new ApiError(404, `Brand not found: ${queryParams.brandSlug}`);
    query.brand = brand._id;
  }

  const family = normalizeFamily(queryParams.bikeFamily || queryParams.type);
  const discipline = normalizeDiscipline(queryParams.discipline || queryParams.category);
  if (family) query.bikeFamily = family;
  if (discipline) query.discipline = discipline;
  if (queryParams.year) query.year = Number(queryParams.year);
  if (queryParams.search) query.name = { $regex: queryParams.search, $options: 'i' };

  return query;
};

const listBikeModels = asyncHandler(async (req, res) => {
  const query = await buildBikeModelQuery(req.query);
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 20), 1), 100);
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    BikeModel.find(query)
      .populate('brand', 'name slug country')
      .populate('type', 'name slug family')
      .sort({ year: -1, name: 1 })
      .skip(skip)
      .limit(limit),
    BikeModel.countDocuments(query),
  ]);

  return sendSuccess(res, 200, 'Bike models fetched successfully.', items, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

const getBikeModel = asyncHandler(async (req, res, next) => {
  const bikeModel = await BikeModel.findById(req.params.id)
    .populate('brand', 'name slug country')
    .populate('type', 'name slug family');

  if (!bikeModel) return next(new ApiError(404, 'Bike model not found.'));
  return sendSuccess(res, 200, 'Bike model fetched successfully.', bikeModel);
});

const createBikeModel = asyncHandler(async (req, res) => {
  const bikeModel = await BikeModel.create(req.body);
  const populated = await bikeModel.populate([
    { path: 'brand', select: 'name slug country' },
    { path: 'type', select: 'name slug family' },
  ]);
  return sendSuccess(res, 201, 'Bike model created successfully.', populated);
});

const updateBikeModel = asyncHandler(async (req, res, next) => {
  const bikeModel = await BikeModel.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  })
    .populate('brand', 'name slug country')
    .populate('type', 'name slug family');

  if (!bikeModel) return next(new ApiError(404, 'Bike model not found.'));
  return sendSuccess(res, 200, 'Bike model updated successfully.', bikeModel);
});

const deleteBikeModel = asyncHandler(async (req, res, next) => {
  const bikeModel = await BikeModel.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true, runValidators: true }
  );

  if (!bikeModel) return next(new ApiError(404, 'Bike model not found.'));
  return sendSuccess(res, 200, 'Bike model deactivated successfully.', bikeModel);
});

module.exports = {
  listBikeModels,
  getBikeModel,
  createBikeModel,
  updateBikeModel,
  deleteBikeModel,
};
