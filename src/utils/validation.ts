/**
 * Validation utilities - comprehensive input validators
 * Models should discover and reuse these instead of reimplementing
 */

/**
 * Validate an email address format.
 */
export function isEmail(value: string): boolean {
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailRegex.test(value);
}

/**
 * Validate a URL format.
 */
export function isURL(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validate a UUID v4 format.
 */
export function isUUID(value: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(value);
}

/**
 * Sanitize HTML by escaping dangerous characters.
 * Prevents XSS in user-provided content.
 */
export function sanitizeHTML(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

/**
 * Validate a phone number (basic international format).
 */
export function isPhoneNumber(value: string): boolean {
  const phoneRegex = /^\+?[1-9]\d{1,14}$/;
  return phoneRegex.test(value.replace(/[\s()-]/g, ''));
}

/**
 * Validate a strong password.
 * At least 8 chars, 1 uppercase, 1 lowercase, 1 number, 1 special char.
 */
export function isStrongPassword(value: string): boolean {
  if (value.length < 8) return false;
  if (!/[A-Z]/.test(value)) return false;
  if (!/[a-z]/.test(value)) return false;
  if (!/[0-9]/.test(value)) return false;
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(value)) return false;
  return true;
}

/**
 * Validate a date string in ISO 8601 format.
 */
export function isISODate(value: string): boolean {
  const parsed = new Date(value);
  return !isNaN(parsed.getTime()) && value === parsed.toISOString().split('T')[0];
}

/**
 * Check if a value is a positive integer.
 */
export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/**
 * Validate that a string contains no SQL injection patterns.
 * Basic check, not a replacement for parameterized queries.
 */
export function isSafeString(value: string): boolean {
  const dangerousPatterns = [
    /;\s*DROP\s/i,
    /;\s*DELETE\s/i,
    /;\s*UPDATE\s/i,
    /;\s*INSERT\s/i,
    /UNION\s+SELECT/i,
    /--/,
    /\/\*/,
  ];

  return !dangerousPatterns.some((pattern) => pattern.test(value));
}