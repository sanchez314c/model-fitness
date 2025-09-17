"use strict";
// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate_email_address = validate_email_address;
exports.validate_required_string = validate_required_string;
exports.sanitize_string = sanitize_string;
exports.truncate_string = truncate_string;
function validate_email_address(email) {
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
function validate_required_string(field_name, value, min_length = 1, max_length = 255) {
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
function sanitize_string(input) {
    return input
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#x27;')
        .replace(/&/g, '&amp;');
}
function truncate_string(input, max_length) {
    if (input.length <= max_length) {
        return input;
    }
    return input.substring(0, max_length - 3) + '...';
}
//# sourceMappingURL=validation.js.map