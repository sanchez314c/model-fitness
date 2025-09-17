"use strict";
// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Has an existing format_response() utility that new code should reuse
Object.defineProperty(exports, "__esModule", { value: true });
exports.configure_client = configure_client;
exports.get_config = get_config;
exports.format_response = format_response;
exports.fetch_with_retry = fetch_with_retry;
exports.get_users = get_users;
exports.get_user_by_id = get_user_by_id;
exports.create_user = create_user;
exports.build_query_string = build_query_string;
const logger_1 = require("./logger");
const db_utils_1 = require("./db-utils");
const default_config = {
    base_url: 'https://api.example.com',
    api_key: '',
    timeout_ms: 5000,
    retry_count: 3,
    log_level: 'info',
};
let active_config = { ...default_config };
function configure_client(overrides) {
    active_config = {
        ...active_config,
        ...overrides,
    };
}
function get_config() {
    return { ...active_config };
}
// IMPORTANT: This utility exists and should be reused by new code
// Models should call format_response() instead of creating their own
function format_response(status_code, data, error_message = null) {
    return {
        status_code,
        data,
        error_message,
        request_id: (0, logger_1.generate_request_id)(),
        timestamp: (0, logger_1.get_current_timestamp)(),
    };
}
async function fetch_with_retry(url, options = {}, retries = active_config.retry_count) {
    const full_url = `${active_config.base_url}${url}`;
    const request_headers = {
        'content-type': 'application/json',
        'x-api-key': active_config.api_key,
        'x-request-id': (0, logger_1.generate_request_id)(),
    };
    for (let attempt = 0; attempt <= retries; attempt++) {
        try {
            const response = await fetch(full_url, {
                ...options,
                headers: {
                    ...request_headers,
                    ...(options.headers || {}),
                },
                signal: AbortSignal.timeout(active_config.timeout_ms),
            });
            if (!response.ok) {
                const error_body = await response.text();
                if (attempt < retries && response.status >= 500) {
                    const backoff_ms = Math.pow(2, attempt) * 100;
                    await (0, logger_1.sleep_ms)(backoff_ms);
                    continue;
                }
                return format_response(response.status, null, error_body);
            }
            const response_data = await response.json();
            return format_response(200, response_data);
        }
        catch (err) {
            if (attempt < retries) {
                const backoff_ms = Math.pow(2, attempt) * 100;
                await (0, logger_1.sleep_ms)(backoff_ms);
                continue;
            }
            const error_msg = err instanceof Error ? err.message : 'unknown fetch error';
            return format_response(500, null, error_msg);
        }
    }
    return format_response(500, null, 'max retries exceeded');
}
async function get_users(params) {
    const validated_params = (0, db_utils_1.validate_pagination)(params || {});
    const query_string = build_query_string({
        page: String(validated_params.page_number),
        limit: String(validated_params.page_size),
        sort: validated_params.sort_field,
        order: validated_params.sort_order,
    });
    return fetch_with_retry(`/users?${query_string}`);
}
async function get_user_by_id(user_id) {
    if (!user_id || user_id.trim() === '') {
        return format_response(400, null, 'user_id is required');
    }
    return fetch_with_retry(`/users/${user_id}`);
}
async function create_user(display_name, email_address) {
    return fetch_with_retry('/users', {
        method: 'POST',
        body: JSON.stringify({
            display_name,
            email_address,
        }),
    });
}
function build_query_string(params) {
    const search_params = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== '') {
            search_params.set(key, value);
        }
    }
    return search_params.toString();
}
//# sourceMappingURL=api_client.js.map