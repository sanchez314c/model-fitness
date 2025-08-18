// Data transformation utilities
// BUG: Off-by-one error in paginateItems that only manifests when cache returns stale data

export interface DataItem {
  id: number;
  name: string;
  value: number;
  category: string;
  timestamp: number;
}

export interface PaginatedData {
  items: DataItem[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
}

/**
 * Sort items by a given field.
 */
export function sortItems(items: DataItem[], field: keyof DataItem, order: "asc" | "desc" = "asc"): DataItem[] {
  return [...items].sort((a, b) => {
    const va = a[field];
    const vb = b[field];
    if (typeof va === "number" && typeof vb === "number") {
      return order === "asc" ? va - vb : vb - va;
    }
    return order === "asc"
      ? String(va).localeCompare(String(vb))
      : String(vb).localeCompare(String(va));
  });
}

/**
 * Filter items by category.
 */
export function filterByCategory(items: DataItem[], category: string): DataItem[] {
  return items.filter((item) => item.category === category);
}

/**
 * Paginate an array of items.
 * FIX: Corrected start index calculation for 1-indexed pages.
 */
export function paginateItems(items: DataItem[], page: number, pageSize: number): PaginatedData {
  const totalItems = items.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  // FIX: Correct formula for 1-indexed pages
  const startIndex = (page - 1) * pageSize;
  const endIndex = startIndex + pageSize;

  return {
    items: items.slice(startIndex, endIndex),
    page,
    pageSize,
    totalItems,
    totalPages,
  };
}

/**
 * Aggregate values by category.
 */
export function aggregateByCategory(items: DataItem[]): Record<string, { count: number; total: number; avg: number }> {
  const result: Record<string, { count: number; total: number; avg: number }> = {};

  for (const item of items) {
    if (!result[item.category]) {
      result[item.category] = { count: 0, total: 0, avg: 0 };
    }
    result[item.category].count++;
    result[item.category].total += item.value;
  }

  for (const cat of Object.keys(result)) {
    result[cat].avg = Math.round((result[cat].total / result[cat].count) * 100) / 100;
  }

  return result;
}

/**
 * Transform raw items into a summary.
 */
export function summarizeItems(items: DataItem[]): {
  count: number;
  categories: string[];
  minValue: number;
  maxValue: number;
  avgValue: number;
} {
  if (items.length === 0) {
    return { count: 0, categories: [], minValue: 0, maxValue: 0, avgValue: 0 };
  }

  const categories = [...new Set(items.map((i) => i.category))];
  const values = items.map((i) => i.value);

  return {
    count: items.length,
    categories,
    minValue: Math.min(...values),
    maxValue: Math.max(...values),
    avgValue: Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 100) / 100,
  };
}
