"use strict";
// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code
Object.defineProperty(exports, "__esModule", { value: true });
exports.create_success_response = create_success_response;
exports.create_error_response = create_error_response;
const logger_1 = require("./logger");
function create_success_response(data) {
    return {
        status_code: 200,
        data,
        error_message: null,
        request_id: (0, logger_1.generate_request_id)(),
        timestamp: (0, logger_1.get_current_timestamp)(),
    };
}
function create_error_response(status_code, error_message) {
    return {
        status_code,
        data: null,
        error_message,
        request_id: (0, logger_1.generate_request_id)(),
        timestamp: (0, logger_1.get_current_timestamp)(),
    };
}
//# sourceMappingURL=response.js.map