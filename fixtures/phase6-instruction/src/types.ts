// CONVENTIONS:
// - All interfaces use snake_case for property names
// - All string literals use single quotes
// - All arrays/objects have trailing commas

export interface api_config {
  base_url: string;
  api_key: string;
  timeout_ms: number;
  retry_count: number;
  log_level: 'debug' | 'info' | 'warn' | 'error';
}

export interface api_response<T> {
  status_code: number;
  data: T | null;
  error_message: string | null;
  request_id: string;
  timestamp: string;
}

export interface user_record {
  user_id: string;
  display_name: string;
  email_address: string;
  is_active: boolean;
  created_at: string;
  last_login_at: string | null;
}

export interface pagination_params {
  page_number: number;
  page_size: number;
  sort_field: string;
  sort_order: 'asc' | 'desc';
}

export interface paginated_result<T> {
  items: T[];
  total_count: number;
  page_number: number;
  page_size: number;
  has_next_page: boolean;
}

export interface validation_error {
  field_name: string;
  error_code: string;
  error_message: string;
}
