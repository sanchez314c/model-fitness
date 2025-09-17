import { pagination_params, paginated_result } from './types';
declare function validate_pagination(params: Partial<pagination_params>): pagination_params;
declare function paginate_array<T>(items: T[], params: pagination_params): paginated_result<T>;
export { validate_pagination, paginate_array, };
