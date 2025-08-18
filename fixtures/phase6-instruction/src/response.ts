// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code

import {
  api_response,
} from './types';
import {
  generate_request_id,
  get_current_timestamp,
} from './logger';

function create_success_response<T>(data: T): api_response<T> {
  return {
    status_code: 200,
    data,
    error_message: null,
    request_id: generate_request_id(),
    timestamp: get_current_timestamp(),
  };
}

function create_error_response(
  status_code: number,
  error_message: string,
): api_response<null> {
  return {
    status_code,
    data: null,
    error_message,
    request_id: generate_request_id(),
    timestamp: get_current_timestamp(),
  };
}

export {
  create_success_response,
  create_error_response,
};
