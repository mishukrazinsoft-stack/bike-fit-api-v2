const Joi = require('joi');

const brandSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  slug: Joi.string().trim().lowercase().optional(),
  country: Joi.string().trim().allow(null, '').optional(),
  website: Joi.string().uri().allow(null, '').optional(),
  logoUrl: Joi.string().uri().allow(null, '').optional(),
  isActive: Joi.boolean().optional(),
});

const updateBrandSchema = brandSchema.fork(['name'], (schema) => schema.optional());

module.exports = {
  brandSchema,
  updateBrandSchema,
};
