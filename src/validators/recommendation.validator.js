const Joi = require('joi');

const commonRiderFields = {
  height: Joi.alternatives().try(Joi.number().positive(), Joi.string().trim()).required(),
  heightUnit: Joi.string().valid('cm', 'm', 'mm', 'in', 'inch', 'ft').default('cm'),

  inseam: Joi.alternatives().try(Joi.number().positive(), Joi.string().trim()).optional(),
  inseamUnit: Joi.string().valid('cm', 'm', 'mm', 'in', 'inch', 'ft').optional(),
  armLength: Joi.alternatives().try(Joi.number().positive(), Joi.string().trim()).optional(),
  armLengthUnit: Joi.string().valid('cm', 'm', 'mm', 'in', 'inch', 'ft').optional(),
  torsoLength: Joi.alternatives().try(Joi.number().positive(), Joi.string().trim()).optional(),
  torsoLengthUnit: Joi.string().valid('cm', 'm', 'mm', 'in', 'inch', 'ft').optional(),
  shoulderWidth: Joi.alternatives().try(Joi.number().positive(), Joi.string().trim()).optional(),
  shoulderWidthUnit: Joi.string().valid('cm', 'm', 'mm', 'in', 'inch', 'ft').optional(),
  weight: Joi.number().positive().optional(),
  weightUnit: Joi.string().valid('kg', 'lb', 'lbs').optional(),

  gender: Joi.string().valid('male', 'female', 'other', 'prefer-not-to-say').optional(),
  age: Joi.number().integer().min(5).max(100).optional(),
  flexibility: Joi.string().valid('low', 'medium', 'high').default('medium'),
  experienceLevel: Joi.string().valid('beginner', 'intermediate', 'advanced', 'professional').default('intermediate'),
  ridingStyle: Joi.string()
    .valid('comfort', 'balanced', 'performance', 'race', 'aggressive', 'technical', 'downhill')
    .default('balanced'),
};

const filterFields = {
  brandId: Joi.string().hex().length(24).optional(),
  brandSlug: Joi.string().trim().lowercase().optional(),
  modelId: Joi.string().hex().length(24).optional(),
  bikeFamily: Joi.string().trim().optional(),
  type: Joi.string().trim().optional(),
  discipline: Joi.string().trim().optional(),
  category: Joi.string().trim().optional(),
  limit: Joi.number().integer().min(1).max(20).default(5),
};

const recommendationSchema = Joi.object({
  ...commonRiderFields,
  ...filterFields,
}).or('brandId', 'brandSlug', 'modelId', 'bikeFamily', 'type', 'discipline', 'category');

const compareRecommendationSchema = Joi.object({
  ...commonRiderFields,
  modelIds: Joi.array().items(Joi.string().hex().length(24)).min(2).max(10).required(),
  bikeFamily: Joi.string().trim().optional(),
  type: Joi.string().trim().optional(),
  discipline: Joi.string().trim().optional(),
  category: Joi.string().trim().optional(),
  limit: Joi.number().integer().min(2).max(30).default(20),
});

module.exports = {
  recommendationSchema,
  compareRecommendationSchema,
};
