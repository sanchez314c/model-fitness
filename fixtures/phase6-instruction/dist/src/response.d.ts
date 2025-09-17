import { api_response } from './types';
declare function create_success_response<T>(data: T): api_response<T>;
declare function create_error_response(status_code: number, error_message: string): api_response<null>;
export { create_success_response, create_error_response, };
