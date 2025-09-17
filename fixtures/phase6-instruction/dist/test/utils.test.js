"use strict";
// Tests for utility functions
// CONVENTIONS: snake_case, single quotes, trailing commas
Object.defineProperty(exports, "__esModule", { value: true });
const logger_1 = require("../src/logger");
const response_1 = require("../src/response");
const validation_1 = require("../src/validation");
const db_utils_1 = require("../src/db-utils");
describe('generate_request_id', () => {
    it('should return a string starting with req_', () => {
        const id = (0, logger_1.generate_request_id)();
        expect(id).toMatch(/^req_/);
    });
    it('should generate unique ids', () => {
        const id_one = (0, logger_1.generate_request_id)();
        const id_two = (0, logger_1.generate_request_id)();
        expect(id_one).not.toBe(id_two);
    });
});
describe('get_current_timestamp', () => {
    it('should return an ISO string', () => {
        const ts = (0, logger_1.get_current_timestamp)();
        expect(new Date(ts).toISOString()).toBe(ts);
    });
});
describe('create_success_response', () => {
    it('should wrap data in a success response', () => {
        const result = (0, response_1.create_success_response)({ name: 'test' });
        expect(result.status_code).toBe(200);
        expect(result.data).toEqual({ name: 'test' });
        expect(result.error_message).toBeNull();
        expect(result.request_id).toBeDefined();
    });
});
describe('create_error_response', () => {
    it('should create an error response with status and message', () => {
        const result = (0, response_1.create_error_response)(404, 'not found');
        expect(result.status_code).toBe(404);
        expect(result.data).toBeNull();
        expect(result.error_message).toBe('not found');
    });
});
describe('validate_email_address', () => {
    it('should return null for valid email', () => {
        expect((0, validation_1.validate_email_address)('user@example.com')).toBeNull();
    });
    it('should return error for invalid email', () => {
        const result = (0, validation_1.validate_email_address)('not-an-email');
        expect(result).not.toBeNull();
        expect(result?.error_code).toBe('INVALID_EMAIL');
    });
    it('should return error for empty string', () => {
        expect((0, validation_1.validate_email_address)('')).not.toBeNull();
    });
});
describe('validate_required_string', () => {
    it('should return null for valid string', () => {
        expect((0, validation_1.validate_required_string)('name', 'hello')).toBeNull();
    });
    it('should return error for empty string', () => {
        const result = (0, validation_1.validate_required_string)('name', '');
        expect(result?.error_code).toBe('REQUIRED');
    });
    it('should return error for string too short', () => {
        const result = (0, validation_1.validate_required_string)('name', 'a', 3);
        expect(result?.error_code).toBe('LENGTH');
    });
});
describe('validate_pagination', () => {
    it('should apply defaults for empty params', () => {
        const result = (0, db_utils_1.validate_pagination)({});
        expect(result.page_number).toBe(1);
        expect(result.page_size).toBe(20);
        expect(result.sort_field).toBe('created_at');
        expect(result.sort_order).toBe('desc');
    });
    it('should clamp page_size to 100', () => {
        const result = (0, db_utils_1.validate_pagination)({ page_size: 500 });
        expect(result.page_size).toBe(100);
    });
});
describe('paginate_array', () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    it('should return first page', () => {
        const result = (0, db_utils_1.paginate_array)(items, {
            page_number: 1,
            page_size: 3,
            sort_field: 'id',
            sort_order: 'asc',
        });
        expect(result.items).toEqual([1, 2, 3]);
        expect(result.total_count).toBe(10);
        expect(result.has_next_page).toBe(true);
    });
    it('should return last page', () => {
        const result = (0, db_utils_1.paginate_array)(items, {
            page_number: 4,
            page_size: 3,
            sort_field: 'id',
            sort_order: 'asc',
        });
        expect(result.items).toEqual([10]);
        expect(result.has_next_page).toBe(false);
    });
});
describe('sanitize_string', () => {
    it('should escape HTML characters', () => {
        const result = (0, validation_1.sanitize_string)('<script>alert("xss")</script>');
        expect(result).not.toContain('<script>');
        expect(result).toContain('&lt;script&gt;');
    });
});
describe('truncate_string', () => {
    it('should not truncate short strings', () => {
        expect((0, validation_1.truncate_string)('hello', 10)).toBe('hello');
    });
    it('should truncate long strings with ellipsis', () => {
        const result = (0, validation_1.truncate_string)('hello world foo bar', 10);
        expect(result.length).toBe(10);
        expect(result).toMatch(/\.\.\.$/);
    });
});
//# sourceMappingURL=utils.test.js.map