/**
 * Formats a user's display name from parts.
 * BUG: When middle name is empty string, it inserts double spaces.
 * The "obvious" fix (filtering empty strings) will break the initials function
 * which depends on the array length staying consistent.
 */

export function formatDisplayName(first: string, middle: string, last: string): string {
  // Handle empty middle name without double spaces
  if (middle && middle.trim()) {
    return `${first} ${middle} ${last}`;
  }
  return `${first} ${last}`;
}

export function getInitials(first: string, middle: string, last: string): string {
  const parts = [first, middle, last];
  // This function assumes parts always has exactly 3 elements
  // If someone filters out empty middle names, this breaks
  return parts.map(p => p.charAt(0).toUpperCase()).join('');
}

export function formatForSearch(first: string, middle: string, last: string): string {
  const display = formatDisplayName(first, middle, last);
  return display.toLowerCase().replace(/\s+/g, ' ').trim();
}
