const Joi = require('joi');

const familyValues = ['road', 'gravel', 'mountain', 'hybrid', 'city', 'e-bike', 'kids', 'other'];
const disciplineValues = [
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
];

const geometrySchema = Joi.object({
  stackMm: Joi.number().min(0).optional(),
  reachMm: Joi.number().min(0).optional(),
  effectiveTopTubeMm: Joi.number().min(0).optional(),
  seatTubeLengthMm: Joi.number().min(0).optional(),
  seatTubeAngleDeg: Joi.number().min(40).max(90).optional(),
  headTubeAngleDeg: Joi.number().min(40).max(90).optional(),
  headTubeLengthMm: Joi.number().min(0).optional(),
  chainstayLengthMm: Joi.number().min(0).optional(),
  wheelbaseMm: Joi.number().min(0).optional(),
  standoverHeightMm: Joi.number().min(0).optional(),
  bottomBracketDropMm: Joi.number().optional(),
  forkOffsetMm: Joi.number().min(0).optional(),
});

const setupSchema = Joi.object({
  stemLengthMm: Joi.number().min(0).optional(),
  handlebarWidthMm: Joi.number().min(0).optional(),
  crankLengthMm: Joi.number().min(0).optional(),
  tireWidth: Joi.string().trim().optional(),
  suspensionSagPercent: Joi.number().min(0).max(40).optional(),
  dropperPost: Joi.string().trim().optional(),
});

const sizeSchema = Joi.object({
  label: Joi.string().trim().required(),
  frameSizeCm: Joi.number().min(0).optional(),
  recommendedHeightMinCm: Joi.number().min(80).max(230).required(),
  recommendedHeightMaxCm: Joi.number().min(Joi.ref('recommendedHeightMinCm')).max(230).required(),
  wheelSize: Joi.string().trim().optional(),
  geometry: geometrySchema.optional(),
  defaultSetup: setupSchema.optional(),
  notes: Joi.string().trim().allow(null, '').optional(),
});

const bikeModelSchema = Joi.object({
  brand: Joi.string().hex().length(24).required(),
  type: Joi.string().hex().length(24).required(),
  name: Joi.string().trim().min(2).max(160).required(),
  slug: Joi.string().trim().lowercase().optional(),
  year: Joi.number().integer().min(1990).max(2100).required(),
  bikeFamily: Joi.string().valid(...familyValues).required(),
  discipline: Joi.string().valid(...disciplineValues).required(),
  material: Joi.string().valid('aluminum', 'carbon', 'steel', 'titanium', 'mixed', 'unknown').optional(),
  gender: Joi.string().valid('unisex', 'male', 'female', 'kids').optional(),
  priceRange: Joi.object({
    min: Joi.number().min(0).optional(),
    max: Joi.number().min(0).optional(),
    currency: Joi.string().trim().length(3).uppercase().optional(),
  }).optional(),
  sizes: Joi.array().items(sizeSchema).min(1).required(),
  isActive: Joi.boolean().optional(),
});

const updateBikeModelSchema = bikeModelSchema.fork(
  ['brand', 'type', 'name', 'year', 'bikeFamily', 'discipline', 'sizes'],
  (schema) => schema.optional()
);

module.exports = {
  bikeModelSchema,
  updateBikeModelSchema,
};
