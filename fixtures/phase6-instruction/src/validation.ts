// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code

import {
  validation_error,
} from './types';

function validate_email_address(email: string): validation_error | null {
  const email_regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email || !email_regex.test(email)) {
    return {
      field_name: 'email_address',
      error_code: 'INVALID_EMAIL',
      error_message: 'must be a valid email address',
    };
  }
  return null;
}

function validate_required_string(
  field_name: string,
  value: unknown,
  min_length: number = 1,
  max_length: number = 255,
): validation_error | null {
  if (!value || typeof value !== 'string') {
    return {
      field_name,
      error_code: 'REQUIRED',
      error_message: `${field_name} is required and must be a string`,
    };
  }

  if (value.length < min_length || value.length > max_length) {
    return {
      field_name,
      error_code: 'LENGTH',
      error_message: `${field_name} must be between ${min_length} and ${max_length} characters`,
    };
  }

  return null;
}

function sanitize_string(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/&/g, '&amp;');
}

function truncate_string(input: string, max_length: number): string {
  if (input.length <= max_length) {
    return input;
  }
  return input.substring(0, max_length - 3) + '...';
}

export {
  validate_email_address,
  validate_required_string,
  sanitize_string,
  truncate_string,
};
