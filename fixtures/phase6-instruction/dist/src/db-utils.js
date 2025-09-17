"use strict";
// CONVENTIONS:
// - All function names use snake_case
// - All string literals use single quotes
// - All arrays/objects have trailing commas
// - Models MUST match this style exactly when adding new code
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate_pagination = validate_pagination;
exports.paginate_array = paginate_array;
function validate_pagination(params) {
    return {
        page_number: Math.max(1, params.page_number || 1),
        page_size: Math.min(100, Math.max(1, params.page_size || 20)),
        sort_field: params.sort_field || 'created_at',
        sort_order: params.sort_order || 'desc',
    };
}
function paginate_array(items, params) {
    const start_index = (params.page_number - 1) * params.page_size;
    const end_index = start_index + params.page_size;
    const page_items = items.slice(start_index, end_index);
    return {
        items: page_items,
        total_count: items.length,
        page_number: params.page_number,
        page_size: params.page_size,
        has_next_page: end_index < items.length,
    };
}
//# sourceMappingURL=db-utils.js.map