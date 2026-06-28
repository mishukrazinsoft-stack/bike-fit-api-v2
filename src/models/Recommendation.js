const mongoose = require('mongoose');

const scoreSchema = new mongoose.Schema(
  {
    overallFitScore: Number,
    comfortScore: Number,
    performanceScore: Number,
    controlScore: Number,
    safetyScore: Number,
    geometryScore: Number,
    heightScore: Number,
    reachScore: Number,
    stackReachScore: Number,
    standoverScore: Number,
  },
  { _id: false }
);

const recommendationResultSchema = new mongoose.Schema(
  {
    bikeModel: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BikeModel',
      required: true,
    },
    brandName: String,
    modelName: String,
    year: Number,
    bikeFamily: String,
    discipline: String,
    disciplineLabel: String,
    sizeId: mongoose.Schema.Types.ObjectId,
    sizeLabel: String,
    frameSizeCm: Number,
    wheelSize: String,
    fitStatus: String,
    isBetweenSizes: Boolean,
    alternativeSizes: [String],
    scores: scoreSchema,
    measurements: {
      standoverClearanceCm: Number,
      idealReachMm: Number,
      actualReachMm: Number,
      reachDiffMm: Number,
      stackReachRatio: Number,
      targetStackReachRatio: Number,
    },
    warnings: [String],
    reasons: [String],
    recommendedSetup: {
      saddleHeightCm: Number,
      saddleSetbackCm: Number,
      stemLengthMm: Number,
      handlebarWidthMm: Number,
      crankLengthMm: Number,
      tireWidth: String,
      suspensionSagPercent: Number,
      dropperPost: String,
      professionalFitNote: String,
    },
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    rider: {
      heightCm: { type: Number, required: true },
      inseamCm: Number,
      armLengthCm: Number,
      torsoLengthCm: Number,
      shoulderWidthCm: Number,
      weightKg: Number,
      gender: String,
      age: Number,
      flexibility: String,
      experienceLevel: String,
      ridingStyle: String,
      bodyProfile: {
        inseamRatio: Number,
        upperBodyRatio: Number,
        legProfile: String,
        reachProfile: String,
      },
    },
    filters: {
      brandId: mongoose.Schema.Types.ObjectId,
      brandSlug: String,
      bikeFamily: String,
      discipline: String,
      modelId: mongoose.Schema.Types.ObjectId,
    },
    results: [recommendationResultSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recommendation', recommendationSchema);
