const round = (value, decimals = 0) => {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return null;
  const factor = 10 ** decimals;
  return Math.round(Number(value) * factor) / factor;
};

const profiles = {
  road: {
    name: 'Road',
    preferredStandoverMinCm: 2,
    preferredStandoverMaxCm: 6,
    defaultStackReachTarget: 1.48,
    reachMultiplier: 2.24,
    setup: { tireWidth: '28 mm', suspensionSagPercent: null },
  },
  gravel: {
    name: 'Gravel',
    preferredStandoverMinCm: 3,
    preferredStandoverMaxCm: 8,
    defaultStackReachTarget: 1.52,
    reachMultiplier: 2.2,
    setup: { tireWidth: '40-45 mm', suspensionSagPercent: null },
  },
  mountain: {
    name: 'Mountain',
    preferredStandoverMinCm: 5,
    preferredStandoverMaxCm: 12,
    defaultStackReachTarget: 1.42,
    reachMultiplier: 2.34,
    setup: { tireWidth: '2.25-2.5 in', suspensionSagPercent: 25 },
  },
  hybrid: {
    name: 'Hybrid',
    preferredStandoverMinCm: 3,
    preferredStandoverMaxCm: 9,
    defaultStackReachTarget: 1.6,
    reachMultiplier: 2.08,
    setup: { tireWidth: '35-45 mm', suspensionSagPercent: null },
  },
  city: {
    name: 'City',
    preferredStandoverMinCm: 4,
    preferredStandoverMaxCm: 12,
    defaultStackReachTarget: 1.68,
    reachMultiplier: 2,
    setup: { tireWidth: '38-50 mm', suspensionSagPercent: null },
  },
  'e-bike': {
    name: 'E-bike',
    preferredStandoverMinCm: 4,
    preferredStandoverMaxCm: 12,
    defaultStackReachTarget: 1.62,
    reachMultiplier: 2.08,
    setup: { tireWidth: '45-55 mm', suspensionSagPercent: null },
  },
};

const disciplineProfiles = {
  road: { targetStackReach: 1.48, reachAdjustmentMm: 0, controlHints: [] },
  'race-road': { targetStackReach: 1.42, reachAdjustmentMm: 8, aggressive: true, controlHints: ['Lower front end and longer reach support performance riding.'] },
  'endurance-road': { targetStackReach: 1.56, reachAdjustmentMm: -10, comfort: true, controlHints: ['Higher stack and shorter reach support comfort on long rides.'] },
  'aero-road': { targetStackReach: 1.4, reachAdjustmentMm: 10, aggressive: true, controlHints: ['Aero road position favors speed but may feel aggressive.'] },
  'time-trial': { targetStackReach: 1.36, reachAdjustmentMm: 18, aggressive: true, controlHints: ['Time-trial geometry is highly position-specific and should be professionally fitted.'] },
  touring: { targetStackReach: 1.62, reachAdjustmentMm: -12, comfort: true, controlHints: ['Touring geometry prioritizes stability and upright comfort.'] },
  gravel: { targetStackReach: 1.52, reachAdjustmentMm: -5, comfort: true, controlHints: ['Gravel fit benefits from stability and all-day comfort.'] },
  'adventure-gravel': { targetStackReach: 1.56, reachAdjustmentMm: -8, comfort: true, controlHints: ['Adventure gravel fit favors comfort and loaded-bike stability.'] },
  cyclocross: { targetStackReach: 1.47, reachAdjustmentMm: 3, controlHints: ['Cyclocross fit keeps control responsive and race-focused.'] },
  xc: { targetStackReach: 1.42, reachAdjustmentMm: 10, controlHints: ['XC geometry supports efficient climbing and quick handling.'] },
  trail: { targetStackReach: 1.4, reachAdjustmentMm: 16, controlHints: ['Trail bikes use longer reach for control on technical terrain.'] },
  enduro: { targetStackReach: 1.37, reachAdjustmentMm: 22, aggressive: true, controlHints: ['Enduro geometry favors descending stability and technical control.'] },
  downhill: { targetStackReach: 1.34, reachAdjustmentMm: 28, aggressive: true, controlHints: ['Downhill geometry is specialized for descending, not general riding.'] },
  'all-mountain': { targetStackReach: 1.38, reachAdjustmentMm: 20, aggressive: true, controlHints: ['All-mountain fit favors technical control and descending confidence.'] },
  'fat-bike': { targetStackReach: 1.45, reachAdjustmentMm: 8, controlHints: ['Fat bike sizing should keep clearance and winter handling in mind.'] },
  hybrid: { targetStackReach: 1.6, reachAdjustmentMm: -14, comfort: true, controlHints: ['Hybrid fit favors a more upright everyday position.'] },
  city: { targetStackReach: 1.68, reachAdjustmentMm: -20, comfort: true, controlHints: ['City fit prioritizes comfort and easy handling.'] },
  commuter: { targetStackReach: 1.62, reachAdjustmentMm: -16, comfort: true, controlHints: ['Commuter fit should be stable, comfortable, and easy to control.'] },
};

const getProfile = (bikeFamily, discipline) => {
  const familyProfile = profiles[bikeFamily] || profiles.road;
  const disciplineProfile = disciplineProfiles[discipline] || {};

  return {
    ...familyProfile,
    targetStackReach: disciplineProfile.targetStackReach || familyProfile.defaultStackReachTarget,
    reachAdjustmentMm: disciplineProfile.reachAdjustmentMm || 0,
    aggressive: Boolean(disciplineProfile.aggressive),
    comfort: Boolean(disciplineProfile.comfort),
    controlHints: disciplineProfile.controlHints || [],
  };
};

const getBodyProfile = (rider) => {
  const height = rider.heightCm;
  const inseamRatio = rider.inseamCm ? rider.inseamCm / height : null;
  const upperBodyRatio = rider.torsoLengthCm && rider.armLengthCm ? (rider.torsoLengthCm + rider.armLengthCm) / height : null;

  let legProfile = 'unknown';
  if (inseamRatio !== null) {
    if (inseamRatio >= 0.47) legProfile = 'long-leg';
    else if (inseamRatio <= 0.43) legProfile = 'short-leg';
    else legProfile = 'average-leg';
  }

  let reachProfile = 'unknown';
  if (upperBodyRatio !== null) {
    if (upperBodyRatio >= 0.74) reachProfile = 'long-reach-body';
    else if (upperBodyRatio <= 0.68) reachProfile = 'short-reach-body';
    else reachProfile = 'average-reach-body';
  }

  return {
    inseamRatio: inseamRatio ? round(inseamRatio, 3) : null,
    upperBodyRatio: upperBodyRatio ? round(upperBodyRatio, 3) : null,
    legProfile,
    reachProfile,
  };
};

const getBikePurposeLabel = (bikeFamily, discipline) => {
  const profile = getProfile(bikeFamily, discipline);
  if (profile.aggressive) return 'Aggressive / technical performance fit';
  if (profile.comfort) return 'Comfort / endurance fit';
  if (bikeFamily === 'mountain') return 'Control-focused off-road fit';
  if (bikeFamily === 'gravel') return 'Stable mixed-surface fit';
  return 'Balanced performance fit';
};

module.exports = {
  getProfile,
  getBodyProfile,
  getBikePurposeLabel,
};
