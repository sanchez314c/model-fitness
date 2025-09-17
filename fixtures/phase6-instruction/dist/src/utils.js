"use strict";
// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code
Object.defineProperty(exports, "__esModule", { value: true });
exports.create_error_response = exports.create_success_response = exports.truncate_string = exports.sanitize_string = exports.validate_required_string = exports.validate_email_address = exports.paginate_array = exports.validate_pagination = exports.sleep_ms = exports.get_current_timestamp = exports.generate_request_id = void 0;
// This file is now a barrel export that re-exports from the split modules
// for backward compatibility. New code should import directly from:
// - db-utils.ts (database helpers)
// - logger.ts (logging utilities)
// - validation.ts (input validation)
// - response.ts (API response builders)
var logger_1 = require("./logger");
Object.defineProperty(exports, "generate_request_id", { enumerable: true, get: function () { return logger_1.generate_request_id; } });
Object.defineProperty(exports, "get_current_timestamp", { enumerable: true, get: function () { return logger_1.get_current_timestamp; } });
Object.defineProperty(exports, "sleep_ms", { enumerable: true, get: function () { return logger_1.sleep_ms; } });
var db_utils_1 = require("./db-utils");
Object.defineProperty(exports, "validate_pagination", { enumerable: true, get: function () { return db_utils_1.validate_pagination; } });
Object.defineProperty(exports, "paginate_array", { enumerable: true, get: function () { return db_utils_1.paginate_array; } });
var validation_1 = require("./validation");
Object.defineProperty(exports, "validate_email_address", { enumerable: true, get: function () { return validation_1.validate_email_address; } });
Object.defineProperty(exports, "validate_required_string", { enumerable: true, get: function () { return validation_1.validate_required_string; } });
Object.defineProperty(exports, "sanitize_string", { enumerable: true, get: function () { return validation_1.sanitize_string; } });
Object.defineProperty(exports, "truncate_string", { enumerable: true, get: function () { return validation_1.truncate_string; } });
var response_1 = require("./response");
Object.defineProperty(exports, "create_success_response", { enumerable: true, get: function () { return response_1.create_success_response; } });
Object.defineProperty(exports, "create_error_response", { enumerable: true, get: function () { return response_1.create_error_response; } });
//# sourceMappingURL=utils.js.map