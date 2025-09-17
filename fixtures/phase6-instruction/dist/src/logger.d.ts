declare function generate_request_id(): string;
declare function get_current_timestamp(): string;
declare function sleep_ms(milliseconds: number): Promise<void>;
export { generate_request_id, get_current_timestamp, sleep_ms, };
