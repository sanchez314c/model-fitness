import { validation_error } from './types';
declare function validate_email_address(email: string): validation_error | null;
declare function validate_required_string(field_name: string, value: unknown, min_length?: number, max_length?: number): validation_error | null;
declare function sanitize_string(input: string): string;
declare function truncate_string(input: string, max_length: number): string;
export { validate_email_address, validate_required_string, sanitize_string, truncate_string, };
