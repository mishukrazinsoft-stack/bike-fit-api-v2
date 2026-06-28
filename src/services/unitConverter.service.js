const ApiError = require('../utils/apiError');

const round = (value, digits = 1) => Number(Number(value).toFixed(digits));

const cmToMm = (value) => value * 10;
const mmToCm = (value) => value / 10;
const inchesToCm = (value) => value * 2.54;
const feetToCm = (value) => value * 30.48;
const kgFromLb = (value) => value * 0.45359237;

const parseHeightString = (value) => {
  const raw = String(value).toLowerCase().replace(/\s+/g, ' ').trim();

  const ftInMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(ft|feet|foot|')\s*(\d+(?:\.\d+)?)?\s*(in|inch|inches|")?$/);
  if (ftInMatch) {
    const feet = Number(ftInMatch[1]);
    const inches = Number(ftInMatch[3] || 0);
    return feetToCm(feet) + inchesToCm(inches);
  }

  const cmMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(cm|centimeter|centimeters)$/);
  if (cmMatch) return Number(cmMatch[1]);

  const mMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(m|meter|meters)$/);
  if (mMatch) return Number(mMatch[1]) * 100;

  const inchMatch = raw.match(/^(\d+(?:\.\d+)?)\s*(in|inch|inches|")$/);
  if (inchMatch) return inchesToCm(Number(inchMatch[1]));

  const numeric = Number(raw);
  if (!Number.isNaN(numeric)) return numeric;

  throw new ApiError(422, 'Invalid height format. Use cm, inches, or example: 5ft 8in.');
};

const toCentimeters = (value, unit = 'cm') => {
  if (value === undefined || value === null || value === '') return null;

  if (typeof value === 'string' && Number.isNaN(Number(value))) {
    return round(parseHeightString(value), 1);
  }

  const number = Number(value);
  if (Number.isNaN(number)) {
    throw new ApiError(422, `Invalid measurement value: ${value}`);
  }

  switch (unit) {
    case 'cm':
      return round(number, 1);
    case 'm':
      return round(number * 100, 1);
    case 'mm':
      return round(number / 10, 1);
    case 'in':
    case 'inch':
      return round(inchesToCm(number), 1);
    case 'ft':
      return round(feetToCm(number), 1);
    default:
      throw new ApiError(422, `Unsupported measurement unit: ${unit}`);
  }
};

const toKilograms = (value, unit = 'kg') => {
  if (value === undefined || value === null || value === '') return null;
  const number = Number(value);
  if (Number.isNaN(number)) throw new ApiError(422, `Invalid weight value: ${value}`);
  if (unit === 'kg') return round(number, 1);
  if (unit === 'lb' || unit === 'lbs') return round(kgFromLb(number), 1);
  throw new ApiError(422, `Unsupported weight unit: ${unit}`);
};

module.exports = {
  round,
  cmToMm,
  mmToCm,
  toCentimeters,
  toKilograms,
};
