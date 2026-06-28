const Brand = require('../models/Brand');
const BikeType = require('../models/BikeType');
const BikeModel = require('../models/BikeModel');
const Recommendation = require('../models/Recommendation');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');

const getStats = asyncHandler(async (req, res) => {
  const [brands, bikeTypes, bikeModels, users, recommendations, latestRecommendations, familyBreakdown] = await Promise.all([
    Brand.countDocuments({ isActive: true }),
    BikeType.countDocuments({ isActive: true }),
    BikeModel.countDocuments({ isActive: true }),
    User.countDocuments({ isActive: true }),
    Recommendation.countDocuments(),
    Recommendation.find().sort({ createdAt: -1 }).limit(5),
    BikeModel.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: '$bikeFamily', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
  ]);

  return sendSuccess(res, 200, 'Dashboard stats fetched successfully.', {
    counts: { brands, bikeTypes, bikeModels, users, recommendations },
    familyBreakdown: familyBreakdown.map((item) => ({ bikeFamily: item._id, count: item.count })),
    latestRecommendations,
  });
});

module.exports = { getStats };
