// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code

function generate_request_id(): string {
  const timestamp_part = Date.now().toString(36);
  const random_part = Math.random().toString(36).substring(2, 8);
  return `req_${timestamp_part}_${random_part}`;
}

function get_current_timestamp(): string {
  return new Date().toISOString();
}

function sleep_ms(milliseconds: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

export {
  generate_request_id,
  get_current_timestamp,
  sleep_ms,
};
