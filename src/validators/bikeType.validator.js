const Joi = require('joi');

const familyValues = ['road', 'gravel', 'mountain', 'hybrid', 'city', 'e-bike', 'kids', 'other'];

const bikeTypeSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  slug: Joi.string().trim().lowercase().optional(),
  family: Joi.string().valid(...familyValues).required(),
  description: Joi.string().trim().allow(null, '').optional(),
  isActive: Joi.boolean().optional(),
});

const updateBikeTypeSchema = bikeTypeSchema.fork(['name', 'family'], (schema) => schema.optional());

module.exports = {
  bikeTypeSchema,
  updateBikeTypeSchema,
};
