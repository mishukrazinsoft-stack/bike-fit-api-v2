const mongoose = require('mongoose');
const makeSlug = require('../utils/slug');

const bikeTypeSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      unique: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    family: {
      type: String,
      enum: ['road', 'gravel', 'mountain', 'hybrid', 'city', 'e-bike', 'kids', 'other'],
      required: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

bikeTypeSchema.pre('validate', function setSlug(next) {
  if (!this.slug && this.name) this.slug = makeSlug(this.name);
  next();
});

module.exports = mongoose.model('BikeType', bikeTypeSchema);
