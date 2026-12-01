export const NAME_MIN = 20;
export const NAME_MAX = 60;
export const ADDRESS_MAX = 400;
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 16;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UPPERCASE_REGEX = /[A-Z]/;
const SPECIAL_CHAR_REGEX = /[^A-Za-z0-9\s]/;

export function validateName(value, label = 'Name') {
  const trimmed = String(value || '').trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length < NAME_MIN || trimmed.length > NAME_MAX) {
    return `${label} must be between ${NAME_MIN} and ${NAME_MAX} characters (currently ${trimmed.length}).`;
  }
  return '';
}

export function validateEmail(value, label = 'Email') {
  const trimmed = String(value || '').trim();
  if (!trimmed) return `${label} is required.`;
  if (!EMAIL_REGEX.test(trimmed) || trimmed.length > 255) {
    return `${label} must be a valid email address.`;
  }
  return '';
}

export function validateAddress(value, label = 'Address') {
  const trimmed = String(value || '').trim();
  if (!trimmed) return `${label} is required.`;
  if (trimmed.length > ADDRESS_MAX) {
    return `${label} must not exceed ${ADDRESS_MAX} characters (currently ${trimmed.length}).`;
  }
  return '';
}

export function validatePassword(value, label = 'Password') {
  const pwd = String(value || '');
  if (!pwd) return `${label} is required.`;
  if (pwd.length < PASSWORD_MIN || pwd.length > PASSWORD_MAX) {
    return `${label} must be between ${PASSWORD_MIN} and ${PASSWORD_MAX} characters.`;
  }
  if (!UPPERCASE_REGEX.test(pwd)) {
    return `${label} must include at least one uppercase letter.`;
  }
  if (!SPECIAL_CHAR_REGEX.test(pwd)) {
    return `${label} must include at least one special character.`;
  }
  return '';
}
