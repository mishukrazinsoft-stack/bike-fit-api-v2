const mongoose = require('mongoose');
const makeSlug = require('../utils/slug');

const geometrySchema = new mongoose.Schema(
  {
    stackMm: Number,
    reachMm: Number,
    effectiveTopTubeMm: Number,
    seatTubeLengthMm: Number,
    seatTubeAngleDeg: Number,
    headTubeAngleDeg: Number,
    headTubeLengthMm: Number,
    chainstayLengthMm: Number,
    wheelbaseMm: Number,
    standoverHeightMm: Number,
    bottomBracketDropMm: Number,
    forkOffsetMm: Number,
  },
  { _id: false }
);

const setupSchema = new mongoose.Schema(
  {
    stemLengthMm: Number,
    handlebarWidthMm: Number,
    crankLengthMm: Number,
    tireWidth: String,
    suspensionSagPercent: Number,
    dropperPost: String,
  },
  { _id: false }
);

const sizeSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      required: true,
      trim: true,
    },
    frameSizeCm: Number,
    recommendedHeightMinCm: {
      type: Number,
      required: true,
    },
    recommendedHeightMaxCm: {
      type: Number,
      required: true,
    },
    wheelSize: String,
    geometry: geometrySchema,
    defaultSetup: setupSchema,
    notes: String,
  },
  { _id: true }
);

const bikeModelSchema = new mongoose.Schema(
  {
    brand: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Brand',
      required: true,
      index: true,
    },
    type: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BikeType',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    slug: {
      type: String,
      lowercase: true,
      trim: true,
      index: true,
    },
    year: {
      type: Number,
      required: true,
      index: true,
    },
    bikeFamily: {
      type: String,
      enum: ['road', 'gravel', 'mountain', 'hybrid', 'city', 'e-bike', 'kids', 'other'],
      required: true,
      index: true,
    },
    discipline: {
      type: String,
      enum: [
        'road',
        'race-road',
        'endurance-road',
        'aero-road',
        'time-trial',
        'touring',
        'gravel',
        'adventure-gravel',
        'cyclocross',
        'xc',
        'trail',
        'enduro',
        'downhill',
        'all-mountain',
        'fat-bike',
        'hybrid',
        'city',
        'commuter',
        'other',
      ],
      required: true,
      index: true,
    },
    material: {
      type: String,
      enum: ['aluminum', 'carbon', 'steel', 'titanium', 'mixed', 'unknown'],
      default: 'unknown',
    },
    gender: {
      type: String,
      enum: ['unisex', 'male', 'female', 'kids'],
      default: 'unisex',
    },
    priceRange: {
      min: Number,
      max: Number,
      currency: { type: String, default: 'USD' },
    },
    sizes: {
      type: [sizeSchema],
      default: [],
      validate: {
        validator: (sizes) => sizes.length > 0,
        message: 'At least one size is required.',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

bikeModelSchema.index({ brand: 1, slug: 1, year: 1 }, { unique: true });

bikeModelSchema.pre('validate', function setSlug(next) {
  if (!this.slug && this.name) this.slug = makeSlug(this.name);
  next();
});

module.exports = mongoose.model('BikeModel', bikeModelSchema);
