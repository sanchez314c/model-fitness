// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code

// This file is now a barrel export that re-exports from the split modules
// for backward compatibility. New code should import directly from:
// - db-utils.ts (database helpers)
// - logger.ts (logging utilities)
// - validation.ts (input validation)
// - response.ts (API response builders)

export {
  generate_request_id,
  get_current_timestamp,
  sleep_ms,
} from './logger';

export {
  validate_pagination,
  paginate_array,
} from './db-utils';

export {
  validate_email_address,
  validate_required_string,
  sanitize_string,
  truncate_string,
} from './validation';

export {
  create_success_response,
  create_error_response,
} from './response';
