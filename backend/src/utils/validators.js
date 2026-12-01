const { body, query } = require('express-validator');

const NAME_MIN = 20;
const NAME_MAX = 60;
const ADDRESS_MAX = 400;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 16;
const ROLES = ['ADMIN', 'USER', 'STORE_OWNER'];

const PASSWORD_UPPERCASE_REGEX = /[A-Z]/;
const PASSWORD_SPECIAL_REGEX = /[^A-Za-z0-9\s]/;

function isValidPassword(value) {
  if (typeof value !== 'string') return false;
  if (value.length < PASSWORD_MIN || value.length > PASSWORD_MAX) return false;
  return PASSWORD_UPPERCASE_REGEX.test(value) && PASSWORD_SPECIAL_REGEX.test(value);
}

const nameRule = (field = 'name', label = 'Name') =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .isLength({ min: NAME_MIN, max: NAME_MAX })
    .withMessage(`${label} must be between ${NAME_MIN} and ${NAME_MAX} characters`);

const emailRule = (field = 'email', label = 'Email') =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .isEmail()
    .withMessage(`${label} must be a valid email address`)
    .isLength({ max: 255 })
    .withMessage(`${label} must not exceed 255 characters`)
    .toLowerCase();

const addressRule = (field = 'address', label = 'Address') =>
  body(field)
    .trim()
    .notEmpty()
    .withMessage(`${label} is required`)
    .isLength({ max: ADDRESS_MAX })
    .withMessage(`${label} must not exceed ${ADDRESS_MAX} characters`);

const passwordRule = (field = 'password', label = 'Password') =>
  body(field)
    .isString()
    .withMessage(`${label} is required`)
    .isLength({ min: PASSWORD_MIN, max: PASSWORD_MAX })
    .withMessage(`${label} must be between ${PASSWORD_MIN} and ${PASSWORD_MAX} characters`)
    .custom((value) => {
      if (!PASSWORD_UPPERCASE_REGEX.test(value)) {
        throw new Error(`${label} must include at least one uppercase letter`);
      }
      if (!PASSWORD_SPECIAL_REGEX.test(value)) {
        throw new Error(`${label} must include at least one special character`);
      }
      return true;
    });

const roleRule = (field = 'role') =>
  body(field)
    .trim()
    .isIn(ROLES)
    .withMessage(`Role must be one of: ${ROLES.join(', ')}`);

const ratingRule = (field = 'rating') =>
  body(field)
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5')
    .toInt();

const sortQueryRules = [
  query('sortBy').optional().isString().trim(),
  query('sortOrder').optional().isString().trim().toUpperCase().isIn(['ASC', 'DESC']),
];

function buildOrderByClause(sortBy, sortOrder, allowedMap, defaultClause) {
  const column = allowedMap[sortBy];
  if (!column) return defaultClause;
  const dir = String(sortOrder || 'ASC').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
  return `${column} ${dir}`;
}

module.exports = {
  NAME_MIN,
  NAME_MAX,
  ADDRESS_MAX,
  PASSWORD_MIN,
  PASSWORD_MAX,
  ROLES,
  isValidPassword,
  nameRule,
  emailRule,
  addressRule,
  passwordRule,
  roleRule,
  ratingRule,
  sortQueryRules,
  buildOrderByClause,
};
