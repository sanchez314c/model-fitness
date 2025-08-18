// String utilities - comprehensive set of string helpers
// Models should discover and reuse these instead of reimplementing

/**
 * Convert a string to a URL-safe slug.
 * "Hello World! 123" -> "hello-world-123"
 */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Truncate a string to maxLength, appending suffix if truncated.
 * truncate("Hello World", 8) -> "Hello..."
 */
export function truncate(input: string, maxLength: number, suffix: string = '...'): string {
  if (input.length <= maxLength) {
    return input;
  }
  return input.substring(0, maxLength - suffix.length) + suffix;
}

/**
 * Capitalize the first letter of a string.
 * "hello world" -> "Hello world"
 */
export function capitalize(input: string): string {
  if (input.length === 0) return input;
  return input.charAt(0).toUpperCase() + input.slice(1);
}

/**
 * Convert camelCase to snake_case.
 * "myVariableName" -> "my_variable_name"
 */
export function camelToSnake(input: string): string {
  return input
    .replace(/([A-Z])/g, '_$1')
    .toLowerCase()
    .replace(/^_/, '');
}

/**
 * Convert snake_case to camelCase.
 * "my_variable_name" -> "myVariableName"
 */
export function snakeToCamel(input: string): string {
  return input.replace(/_([a-z])/g, (_match, letter) => letter.toUpperCase());
}

/**
 * Strip HTML tags from a string.
 * "<p>Hello <b>world</b></p>" -> "Hello world"
 */
export function stripHtml(input: string): string {
  return input.replace(/<[^>]*>/g, '');
}

/**
 * Escape special HTML characters.
 */
export function escapeHtml(input: string): string {
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
  };
  return input.replace(/[&<>"']/g, (char) => map[char] || char);
}

/**
 * Count words in a string.
 */
export function wordCount(input: string): number {
  const trimmed = input.trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}
