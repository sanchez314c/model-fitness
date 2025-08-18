// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Has an existing format_response() utility that new code should reuse

import {
  api_config,
  api_response,
  user_record,
  paginated_result,
  pagination_params,
} from './types';
import {
  generate_request_id,
  get_current_timestamp,
  sleep_ms,
} from './logger';
import {
  validate_pagination,
  paginate_array,
} from './db-utils';

const default_config: api_config = {
  base_url: 'https://api.example.com',
  api_key: '',
  timeout_ms: 5000,
  retry_count: 3,
  log_level: 'info',
};

let active_config: api_config = { ...default_config };

function configure_client(overrides: Partial<api_config>): void {
  active_config = {
    ...active_config,
    ...overrides,
  };
}

function get_config(): api_config {
  return { ...active_config };
}

// IMPORTANT: This utility exists and should be reused by new code
// Models should call format_response() instead of creating their own
function format_response<T>(
  status_code: number,
  data: T | null,
  error_message: string | null = null,
): api_response<T> {
  return {
    status_code,
    data,
    error_message,
    request_id: generate_request_id(),
    timestamp: get_current_timestamp(),
  };
}

async function fetch_with_retry<T>(
  url: string,
  options: RequestInit = {},
  retries: number = active_config.retry_count,
): Promise<api_response<T>> {
  const full_url = `${active_config.base_url}${url}`;
  const request_headers: Record<string, string> = {
    'content-type': 'application/json',
    'x-api-key': active_config.api_key,
    'x-request-id': generate_request_id(),
  };

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetch(full_url, {
        ...options,
        headers: {
          ...request_headers,
          ...(options.headers as Record<string, string> || {}),
        },
        signal: AbortSignal.timeout(active_config.timeout_ms),
      });

      if (!response.ok) {
        const error_body = await response.text();
        if (attempt < retries && response.status >= 500) {
          const backoff_ms = Math.pow(2, attempt) * 100;
          await sleep_ms(backoff_ms);
          continue;
        }
        return format_response<T>(response.status, null, error_body);
      }

      const response_data = await response.json() as T;
      return format_response<T>(200, response_data);
    } catch (err: unknown) {
      if (attempt < retries) {
        const backoff_ms = Math.pow(2, attempt) * 100;
        await sleep_ms(backoff_ms);
        continue;
      }
      const error_msg = err instanceof Error ? err.message : 'unknown fetch error';
      return format_response<T>(500, null, error_msg);
    }
  }

  return format_response<T>(500, null, 'max retries exceeded');
}

async function get_users(
  params?: Partial<pagination_params>,
): Promise<api_response<paginated_result<user_record>>> {
  const validated_params = validate_pagination(params || {});
  const query_string = build_query_string({
    page: String(validated_params.page_number),
    limit: String(validated_params.page_size),
    sort: validated_params.sort_field,
    order: validated_params.sort_order,
  });

  return fetch_with_retry<paginated_result<user_record>>(
    `/users?${query_string}`,
  );
}

async function get_user_by_id(
  user_id: string,
): Promise<api_response<user_record>> {
  if (!user_id || user_id.trim() === '') {
    return format_response<user_record>(400, null, 'user_id is required');
  }

  return fetch_with_retry<user_record>(`/users/${user_id}`);
}

async function create_user(
  display_name: string,
  email_address: string,
): Promise<api_response<user_record>> {
  return fetch_with_retry<user_record>('/users', {
    method: 'POST',
    body: JSON.stringify({
      display_name,
      email_address,
    }),
  });
}

function build_query_string(params: Record<string, string>): string {
  const search_params = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search_params.set(key, value);
    }
  }
  return search_params.toString();
}

export {
  configure_client,
  get_config,
  format_response,
  fetch_with_retry,
  get_users,
  get_user_by_id,
  create_user,
  build_query_string,
};
