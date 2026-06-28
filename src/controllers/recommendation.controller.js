const Recommendation = require('../models/Recommendation');
const ApiError = require('../utils/apiError');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const { calculateRecommendation, compareBikeModels } = require('../services/recommendation.service');

const calculate = asyncHandler(async (req, res) => {
  const data = await calculateRecommendation(req.body, req.user || null);
  return sendSuccess(res, 201, 'Bike recommendation calculated successfully.', data);
});

const compare = asyncHandler(async (req, res) => {
  const data = await compareBikeModels(req.body, req.user || null);
  return sendSuccess(res, 201, 'Bike comparison calculated successfully.', data);
});

const getRecommendation = asyncHandler(async (req, res, next) => {
  const recommendation = await Recommendation.findById(req.params.id)
    .populate('user', 'name email')
    .populate('results.bikeModel', 'name slug year bikeFamily discipline');

  if (!recommendation) return next(new ApiError(404, 'Recommendation not found.'));
  return sendSuccess(res, 200, 'Recommendation fetched successfully.', recommendation);
});

const listMyRecommendations = asyncHandler(async (req, res) => {
  const recommendations = await Recommendation.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  return sendSuccess(res, 200, 'Recommendation history fetched successfully.', recommendations);
});

const listAllRecommendations = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page || 1), 1);
  const limit = Math.min(Math.max(Number(req.query.limit || 25), 1), 100);
  const skip = (page - 1) * limit;
  const query = {};

  if (req.query.bikeFamily) query['filters.bikeFamily'] = req.query.bikeFamily;
  if (req.query.discipline) query['filters.discipline'] = req.query.discipline;

  const [items, total] = await Promise.all([
    Recommendation.find(query)
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Recommendation.countDocuments(query),
  ]);

  return sendSuccess(res, 200, 'All recommendation history fetched successfully.', items, {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});

module.exports = {
  calculate,
  compare,
  getRecommendation,
  listMyRecommendations,
  listAllRecommendations,
};
