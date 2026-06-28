const mongoose = require('mongoose');
const Brand = require('../models/Brand');
const BikeModel = require('../models/BikeModel');
const Recommendation = require('../models/Recommendation');
const ApiError = require('../utils/apiError');
const { round, cmToMm, mmToCm, toCentimeters, toKilograms } = require('./unitConverter.service');
const { getProfile, getBodyProfile, getBikePurposeLabel } = require('./fitRules.service');

const clamp = (value, min = 0, max = 100) => Math.max(min, Math.min(max, value));

const familyAliases = {
  mtb: 'mountain',
  mountainbike: 'mountain',
  mountain_bike: 'mountain',
  mountain: 'mountain',
  road: 'road',
  gravel: 'gravel',
  hybrid: 'hybrid',
  city: 'city',
  commuter: 'city',
  ebike: 'e-bike',
  e_bike: 'e-bike',
  'e-bike': 'e-bike',
  kids: 'kids',
};

const disciplineAliases = {
  geometry: null,
  road: 'road',
  race: 'race-road',
  race_road: 'race-road',
  endurance: 'endurance-road',
  endurance_road: 'endurance-road',
  aero: 'aero-road',
  aero_road: 'aero-road',
  tt: 'time-trial',
  time_trial: 'time-trial',
  triathlon: 'time-trial',
  touring: 'touring',
  gravel: 'gravel',
  adventure: 'adventure-gravel',
  adventure_gravel: 'adventure-gravel',
  cyclocross: 'cyclocross',
  cx: 'cyclocross',
  xc: 'xc',
  cross_country: 'xc',
  trail: 'trail',
  enduro: 'enduro',
  endoreo: 'enduro',
  downhill: 'downhill',
  dh: 'downhill',
  all_mountain: 'all-mountain',
  fat: 'fat-bike',
  fat_bike: 'fat-bike',
  hybrid: 'hybrid',
  city: 'city',
  commuter: 'commuter',
};

const normalizeText = (value) => {
  if (!value) return null;
  return String(value).toLowerCase().trim().replace(/\s+/g, '_').replace(/-/g, '_');
};

const normalizeFamily = (value) => {
  const key = normalizeText(value);
  return key ? familyAliases[key] || key.replace(/_/g, '-') : null;
};

const normalizeDiscipline = (value) => {
  const key = normalizeText(value);
  if (!key) return null;
  return Object.prototype.hasOwnProperty.call(disciplineAliases, key)
    ? disciplineAliases[key]
    : key.replace(/_/g, '-');
};

const normalizeRiderInput = (payload) => {
  const heightCm = toCentimeters(payload.height, payload.heightUnit || 'cm');

  if (!heightCm || heightCm < 80 || heightCm > 230) {
    throw new ApiError(422, 'Height must be between 80cm and 230cm.');
  }

  const rider = {
    heightCm,
    inseamCm: toCentimeters(payload.inseam, payload.inseamUnit || payload.heightUnit || 'cm'),
    armLengthCm: toCentimeters(payload.armLength, payload.armLengthUnit || 'cm'),
    torsoLengthCm: toCentimeters(payload.torsoLength, payload.torsoLengthUnit || 'cm'),
    shoulderWidthCm: toCentimeters(payload.shoulderWidth, payload.shoulderWidthUnit || 'cm'),
    weightKg: toKilograms(payload.weight, payload.weightUnit || 'kg'),
    gender: payload.gender || null,
    age: payload.age || null,
    flexibility: payload.flexibility || 'medium',
    experienceLevel: payload.experienceLevel || 'intermediate',
    ridingStyle: payload.ridingStyle || 'balanced',
  };

  return {
    ...rider,
    bodyProfile: getBodyProfile(rider),
  };
};

const createBikeQuery = async (filters) => {
  const query = { isActive: true };

  if (filters.modelId) {
    if (!mongoose.Types.ObjectId.isValid(filters.modelId)) throw new ApiError(422, 'Invalid modelId.');
    query._id = filters.modelId;
  }

  if (filters.modelIds?.length) {
    const invalidId = filters.modelIds.find((id) => !mongoose.Types.ObjectId.isValid(id));
    if (invalidId) throw new ApiError(422, `Invalid modelId: ${invalidId}`);
    query._id = { $in: filters.modelIds };
  }

  if (filters.brandId) {
    if (!mongoose.Types.ObjectId.isValid(filters.brandId)) throw new ApiError(422, 'Invalid brandId.');
    query.brand = filters.brandId;
  }

  if (!filters.brandId && filters.brandSlug) {
    const brand = await Brand.findOne({ slug: filters.brandSlug, isActive: true });
    if (!brand) throw new ApiError(404, `Brand not found: ${filters.brandSlug}`);
    query.brand = brand._id;
  }

  if (filters.bikeFamily) query.bikeFamily = filters.bikeFamily;
  if (filters.discipline) query.discipline = filters.discipline;

  return query;
};

const getHeightScore = (heightCm, size) => {
  const min = size.recommendedHeightMinCm;
  const max = size.recommendedHeightMaxCm;
  const center = (min + max) / 2;
  const range = Math.max(max - min, 1);

  if (heightCm >= min && heightCm <= max) {
    return clamp(100 - (Math.abs(heightCm - center) / range) * 16);
  }

  const distance = heightCm < min ? min - heightCm : heightCm - max;
  return clamp(82 - distance * 8);
};

const getBetweenSizeSignal = (rider, bike) => {
  const sizes = [...(bike.sizes || [])].sort((a, b) => a.recommendedHeightMinCm - b.recommendedHeightMinCm);
  const matches = sizes.filter(
    (size) => rider.heightCm >= size.recommendedHeightMinCm && rider.heightCm <= size.recommendedHeightMaxCm
  );

  if (matches.length > 1) {
    return {
      isBetweenSizes: true,
      alternativeSizes: matches.map((size) => size.label),
      message: `Your height overlaps multiple sizes (${matches.map((size) => size.label).join(', ')}). Choose smaller for control/comfort, larger for a stretched performance fit.`,
    };
  }

  const closestBoundary = sizes
    .flatMap((size) => [
      { label: size.label, boundary: size.recommendedHeightMinCm },
      { label: size.label, boundary: size.recommendedHeightMaxCm },
    ])
    .map((item) => ({ ...item, distance: Math.abs(rider.heightCm - item.boundary) }))
    .sort((a, b) => a.distance - b.distance)[0];

  if (closestBoundary && closestBoundary.distance <= 2) {
    return {
      isBetweenSizes: true,
      alternativeSizes: [],
      message: 'Your height is very close to a size boundary. Fit preference and inseam are important.',
    };
  }

  return { isBetweenSizes: false, alternativeSizes: [], message: null };
};

const getStandoverResult = (rider, size, bikeFamily, discipline) => {
  if (!rider.inseamCm || !size.geometry?.standoverHeightMm) {
    return { score: 75, warning: null, reason: null, clearanceCm: null };
  }

  const profile = getProfile(bikeFamily, discipline);
  const clearanceCm = round(rider.inseamCm - mmToCm(size.geometry.standoverHeightMm), 1);
  const preferredMin = profile.preferredStandoverMinCm;
  const preferredMax = profile.preferredStandoverMaxCm;

  if (clearanceCm < 0) {
    return {
      score: 20,
      warning: `Standover height is ${Math.abs(clearanceCm)}cm above your inseam. This size may be unsafe.`,
      reason: 'Standover clearance is too tight for safe mounting and control.',
      clearanceCm,
    };
  }

  if (clearanceCm < preferredMin) {
    return {
      score: 55,
      warning: `Only ${clearanceCm}cm standover clearance. Preferred minimum for this category is about ${preferredMin}cm.`,
      reason: 'Standover clearance is lower than preferred for this bike category.',
      clearanceCm,
    };
  }

  if (clearanceCm <= preferredMax) {
    return {
      score: 100,
      warning: null,
      reason: `Standover clearance is good at ${clearanceCm}cm.`,
      clearanceCm,
    };
  }

  return {
    score: 86,
    warning: null,
    reason: `Standover clearance is generous at ${clearanceCm}cm.`,
    clearanceCm,
  };
};

const estimateIdealReach = (rider, bikeFamily, discipline, ridingStyle) => {
  const profile = getProfile(bikeFamily, discipline);
  let target = rider.heightCm * profile.reachMultiplier + profile.reachAdjustmentMm;

  if (ridingStyle === 'comfort') target -= 12;
  if (ridingStyle === 'performance') target += 4;
  if (ridingStyle === 'race' || ridingStyle === 'aggressive') target += 12;
  if (ridingStyle === 'technical' || ridingStyle === 'downhill') target += 10;

  if (rider.flexibility === 'low') target -= 8;
  if (rider.flexibility === 'high') target += 5;

  if (rider.torsoLengthCm && rider.armLengthCm) {
    const upperBodyRatio = (rider.torsoLengthCm + rider.armLengthCm) / rider.heightCm;
    if (upperBodyRatio >= 0.74) target += 14;
    if (upperBodyRatio <= 0.68) target -= 14;
  }

  return round(target, 0);
};

const getReachScore = (rider, size, bikeFamily, discipline) => {
  if (!size.geometry?.reachMm) return { score: 75, warning: null, reason: null, idealReach: null, reachDiffMm: null };

  const idealReach = estimateIdealReach(rider, bikeFamily, discipline, rider.ridingStyle);
  const diff = size.geometry.reachMm - idealReach;
  const absDiff = Math.abs(diff);
  const score = clamp(100 - absDiff * 1.7);

  let warning = null;
  if (diff > 35) warning = 'Reach may feel too long and stretched for your body measurements.';
  if (diff < -35) warning = 'Reach may feel too short, compact, or cramped.';

  return {
    score,
    warning,
    idealReach,
    reachDiffMm: round(diff, 0),
    reason: `Reach is ${size.geometry.reachMm}mm; estimated target is around ${idealReach}mm.`,
  };
};

const getStackReachScore = (rider, size, bikeFamily, discipline) => {
  const stack = size.geometry?.stackMm;
  const reach = size.geometry?.reachMm;
  if (!stack || !reach) return { score: 75, reason: null, ratio: null, target: null };

  const profile = getProfile(bikeFamily, discipline);
  const ratio = stack / reach;
  let target = profile.targetStackReach;

  if (rider.flexibility === 'low') target += 0.05;
  if (rider.flexibility === 'high') target -= 0.03;
  if (rider.ridingStyle === 'comfort') target += 0.04;
  if (['race', 'aggressive'].includes(rider.ridingStyle)) target -= 0.04;

  const score = clamp(100 - Math.abs(ratio - target) * 250);
  return {
    score,
    ratio: round(ratio, 2),
    target: round(target, 2),
    reason: `Stack/reach ratio is ${round(ratio, 2)}; target for this fit is around ${round(target, 2)}.`,
  };
};

const getDisciplineControlScore = (size, bikeFamily, discipline) => {
  const geo = size.geometry || {};
  let score = 80;
  const reasons = [];

  if (bikeFamily === 'mountain') {
    if (['enduro', 'downhill', 'trail', 'all-mountain'].includes(discipline)) {
      if (geo.headTubeAngleDeg && geo.headTubeAngleDeg <= 66) {
        score += 10;
        reasons.push('Slack head angle improves descending stability.');
      }
      if (geo.wheelbaseMm && geo.wheelbaseMm >= 1160) {
        score += 8;
        reasons.push('Longer wheelbase improves high-speed control.');
      }
      if (geo.seatTubeAngleDeg && geo.seatTubeAngleDeg >= 75) {
        score += 5;
        reasons.push('Steeper seat tube helps keep climbing position efficient on modern MTB geometry.');
      }
    }

    if (discipline === 'xc') {
      if (geo.headTubeAngleDeg && geo.headTubeAngleDeg >= 67) {
        score += 8;
        reasons.push('XC-friendly head angle keeps handling efficient.');
      }
      if (geo.chainstayLengthMm && geo.chainstayLengthMm <= 445) {
        score += 5;
        reasons.push('Shorter chainstay supports responsive climbing and acceleration.');
      }
    }
  }

  if (bikeFamily === 'road' || bikeFamily === 'gravel') {
    if (geo.wheelbaseMm && geo.wheelbaseMm >= 1000 && ['gravel', 'adventure-gravel', 'touring'].includes(discipline)) {
      score += 8;
      reasons.push('Longer wheelbase supports stable endurance riding.');
    }
    if (geo.headTubeAngleDeg && geo.headTubeAngleDeg >= 72 && ['race-road', 'aero-road'].includes(discipline)) {
      score += 6;
      reasons.push('Road race geometry supports quick handling.');
    }
  }

  return { score: clamp(score), reasons };
};

const getBeginnerWarning = (rider, bikeFamily, discipline) => {
  const profile = getProfile(bikeFamily, discipline);
  if (rider.experienceLevel === 'beginner' && profile.aggressive) {
    return 'This geometry can feel aggressive for beginners. Consider an endurance, trail, or comfort-oriented model.';
  }
  return null;
};

const getFitStatus = (score) => {
  if (score >= 90) return 'Best Match';
  if (score >= 80) return 'Good Match';
  if (score >= 70) return 'Usable with Setup Adjustment';
  if (score >= 60) return 'Borderline Fit';
  return 'Not Recommended';
};

const getSaddleHeight = (rider) => {
  if (!rider.inseamCm) return null;
  return round(rider.inseamCm * 0.883, 1);
};

const getCrankLength = (rider, defaultValue) => {
  if (defaultValue) return defaultValue;
  if (rider.heightCm < 165) return 165;
  if (rider.heightCm < 176) return 170;
  if (rider.heightCm < 188) return 172.5;
  return 175;
};

const getHandlebarWidth = (rider, bikeFamily, defaultValue) => {
  if (defaultValue) return defaultValue;
  if (bikeFamily === 'mountain') return rider.heightCm < 170 ? 740 : 780;
  if (rider.shoulderWidthCm) return round(cmToMm(rider.shoulderWidthCm), 0);
  return bikeFamily === 'road' ? 420 : 440;
};

const buildSetup = (rider, bike, size) => {
  const defaultSetup = size.defaultSetup || {};
  const profile = getProfile(bike.bikeFamily, bike.discipline);

  return {
    saddleHeightCm: getSaddleHeight(rider),
    saddleSetbackCm: rider.inseamCm ? round(rider.inseamCm * 0.055, 1) : null,
    stemLengthMm: defaultSetup.stemLengthMm || (bike.bikeFamily === 'mountain' ? 50 : 90),
    handlebarWidthMm: getHandlebarWidth(rider, bike.bikeFamily, defaultSetup.handlebarWidthMm),
    crankLengthMm: getCrankLength(rider, defaultSetup.crankLengthMm),
    tireWidth: defaultSetup.tireWidth || profile.setup.tireWidth || null,
    suspensionSagPercent: defaultSetup.suspensionSagPercent || profile.setup.suspensionSagPercent || null,
    dropperPost: defaultSetup.dropperPost || (['trail', 'enduro', 'downhill', 'all-mountain'].includes(bike.discipline) ? 'Recommended' : null),
    professionalFitNote: 'Final contact-point setup should be checked by a qualified bike fitter before long rides or racing.',
  };
};

const scoreBikeSize = (rider, bike, size) => {
  const warnings = [];
  const reasons = [];
  const profile = getProfile(bike.bikeFamily, bike.discipline);
  const betweenSize = getBetweenSizeSignal(rider, bike);

  if (betweenSize.message) reasons.push(betweenSize.message);
  reasons.push(...profile.controlHints);

  const heightScore = getHeightScore(rider.heightCm, size);
  if (heightScore >= 90) reasons.push('Your height sits strongly inside this frame size range.');
  if (heightScore < 70) warnings.push('Your height is outside or near the edge of this size range.');

  const standover = getStandoverResult(rider, size, bike.bikeFamily, bike.discipline);
  if (standover.warning) warnings.push(standover.warning);
  if (standover.reason) reasons.push(standover.reason);

  const reach = getReachScore(rider, size, bike.bikeFamily, bike.discipline);
  if (reach.warning) warnings.push(reach.warning);
  if (reach.reason) reasons.push(reach.reason);

  const stackReach = getStackReachScore(rider, size, bike.bikeFamily, bike.discipline);
  if (stackReach.reason) reasons.push(stackReach.reason);

  const control = getDisciplineControlScore(size, bike.bikeFamily, bike.discipline);
  reasons.push(...control.reasons);

  const beginnerWarning = getBeginnerWarning(rider, bike.bikeFamily, bike.discipline);
  if (beginnerWarning) warnings.push(beginnerWarning);

  const geometryScore = round(heightScore * 0.32 + reach.score * 0.3 + stackReach.score * 0.22 + standover.score * 0.16, 0);
  const safetyScore = round(standover.score * 0.6 + heightScore * 0.28 + (beginnerWarning ? 60 : 100) * 0.12, 0);
  const comfortScore = round(stackReach.score * 0.38 + standover.score * 0.26 + heightScore * 0.2 + reach.score * 0.16, 0);
  const performanceScore = round(reach.score * 0.36 + heightScore * 0.28 + stackReach.score * 0.18 + control.score * 0.18, 0);
  const controlScore = round(control.score * 0.45 + reach.score * 0.24 + safetyScore * 0.31, 0);

  let overallFitScore = round(
    heightScore * 0.24 +
      reach.score * 0.23 +
      stackReach.score * 0.18 +
      standover.score * 0.2 +
      control.score * 0.15,
    0
  );

  if (warnings.some((warning) => warning.toLowerCase().includes('unsafe'))) overallFitScore = Math.min(overallFitScore, 55);

  return {
    bikeModel: bike._id,
    brandName: bike.brand.name,
    modelName: bike.name,
    year: bike.year,
    bikeFamily: bike.bikeFamily,
    discipline: bike.discipline,
    disciplineLabel: getBikePurposeLabel(bike.bikeFamily, bike.discipline),
    sizeId: size._id,
    sizeLabel: size.label,
    frameSizeCm: size.frameSizeCm || null,
    wheelSize: size.wheelSize || null,
    fitStatus: getFitStatus(overallFitScore),
    isBetweenSizes: betweenSize.isBetweenSizes,
    alternativeSizes: betweenSize.alternativeSizes,
    scores: {
      overallFitScore,
      comfortScore,
      performanceScore,
      controlScore,
      safetyScore,
      geometryScore,
      heightScore: round(heightScore, 0),
      reachScore: round(reach.score, 0),
      stackReachScore: round(stackReach.score, 0),
      standoverScore: round(standover.score, 0),
    },
    measurements: {
      standoverClearanceCm: standover.clearanceCm,
      idealReachMm: reach.idealReach,
      actualReachMm: size.geometry?.reachMm || null,
      reachDiffMm: reach.reachDiffMm,
      stackReachRatio: stackReach.ratio,
      targetStackReachRatio: stackReach.target,
    },
    warnings: [...new Set(warnings)],
    reasons: [...new Set(reasons)].slice(0, 10),
    recommendedSetup: buildSetup(rider, bike, size),
  };
};

const loadAndScoreBikes = async (payload, rider, filters, limit) => {
  const query = await createBikeQuery(filters);
  const bikes = await BikeModel.find(query)
    .populate('brand', 'name slug country')
    .populate('type', 'name slug family')
    .lean();

  if (!bikes.length) {
    throw new ApiError(404, 'No active bike models found for the selected filters.');
  }

  const results = bikes
    .flatMap((bike) => bike.sizes.map((size) => scoreBikeSize(rider, bike, size)))
    .sort((a, b) => b.scores.overallFitScore - a.scores.overallFitScore)
    .slice(0, limit);

  return { bikes, results };
};

const calculateRecommendation = async (payload, user = null) => {
  const rider = normalizeRiderInput(payload);
  const filters = {
    brandId: payload.brandId || null,
    brandSlug: payload.brandSlug || null,
    bikeFamily: normalizeFamily(payload.bikeFamily || payload.type),
    discipline: normalizeDiscipline(payload.discipline || payload.category),
    modelId: payload.modelId || null,
  };

  const limit = clamp(Number(payload.limit || 5), 1, 20);
  const { results } = await loadAndScoreBikes(payload, rider, filters, limit);

  const recommendation = await Recommendation.create({
    user: user?._id || null,
    rider,
    filters,
    results,
  });

  return {
    recommendationId: recommendation._id,
    rider,
    filters,
    topRecommendation: results[0] || null,
    recommendations: results,
  };
};

const compareBikeModels = async (payload, user = null) => {
  const rider = normalizeRiderInput(payload);
  const filters = {
    modelIds: payload.modelIds,
    brandId: null,
    brandSlug: null,
    bikeFamily: normalizeFamily(payload.bikeFamily || payload.type),
    discipline: normalizeDiscipline(payload.discipline || payload.category),
  };
  const limit = clamp(Number(payload.limit || 20), 2, 30);
  const { results } = await loadAndScoreBikes(payload, rider, filters, limit);

  const byModel = results.reduce((carry, result) => {
    const key = String(result.bikeModel);
    if (!carry[key] || result.scores.overallFitScore > carry[key].scores.overallFitScore) {
      carry[key] = result;
    }
    return carry;
  }, {});

  const comparison = Object.values(byModel).sort((a, b) => b.scores.overallFitScore - a.scores.overallFitScore);
  const best = comparison[0] || null;

  const recommendation = await Recommendation.create({
    user: user?._id || null,
    rider,
    filters: { bikeFamily: filters.bikeFamily, discipline: filters.discipline },
    results: comparison,
  });

  return {
    recommendationId: recommendation._id,
    rider,
    comparedModels: payload.modelIds,
    bestMatch: best,
    comparison,
  };
};

module.exports = {
  calculateRecommendation,
  compareBikeModels,
  normalizeFamily,
  normalizeDiscipline,
};
