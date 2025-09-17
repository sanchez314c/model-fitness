"use strict";
// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code
Object.defineProperty(exports, "__esModule", { value: true });
exports.generate_request_id = generate_request_id;
exports.get_current_timestamp = get_current_timestamp;
exports.sleep_ms = sleep_ms;
function generate_request_id() {
    const timestamp_part = Date.now().toString(36);
    const random_part = Math.random().toString(36).substring(2, 8);
    return `req_${timestamp_part}_${random_part}`;
}
function get_current_timestamp() {
    return new Date().toISOString();
}
function sleep_ms(milliseconds) {
    return new Promise((resolve) => {
        setTimeout(resolve, milliseconds);
    });
}
//# sourceMappingURL=logger.js.map