const Joi = require('joi');

// Development/test emails like admin@bikefit.test are valid for local projects,
// but Joi blocks unknown TLDs by default. tlds.allow=false keeps proper email
// format validation while allowing local/custom domains.
const emailSchema = Joi.string()
  .trim()
  .lowercase()
  .email({ tlds: { allow: false } })
  .required()
  .messages({
    'string.email': 'Please provide a valid email address.',
    'string.empty': 'Email is required.',
    'any.required': 'Email is required.',
  });

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required().messages({
    'string.empty': 'Name is required.',
    'string.min': 'Name must be at least 2 characters.',
    'string.max': 'Name must be less than or equal to 120 characters.',
    'any.required': 'Name is required.',
  }),
  email: emailSchema,
  password: Joi.string().min(8).max(72).required().messages({
    'string.empty': 'Password is required.',
    'string.min': 'Password must be at least 8 characters.',
    'string.max': 'Password must be less than or equal to 72 characters.',
    'any.required': 'Password is required.',
  }),
});

const loginSchema = Joi.object({
  email: emailSchema,
  password: Joi.string().required().messages({
    'string.empty': 'Password is required.',
    'any.required': 'Password is required.',
  }),
});

module.exports = {
  registerSchema,
  loginSchema,
};
