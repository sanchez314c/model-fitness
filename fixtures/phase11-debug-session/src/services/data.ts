// Data fetching service
// Simulates an external API call that sometimes takes >100ms to respond.
// When it takes >100ms, the cache race condition in cache.ts triggers.

import { DataItem } from "../utils/transform";

// Simulated dataset
const dataset: DataItem[] = [
  { id: 1, name: "Alpha Widget", value: 29.99, category: "widgets", timestamp: 1700000000 },
  { id: 2, name: "Beta Gadget", value: 49.99, category: "gadgets", timestamp: 1700001000 },
  { id: 3, name: "Gamma Widget", value: 19.99, category: "widgets", timestamp: 1700002000 },
  { id: 4, name: "Delta Tool", value: 99.99, category: "tools", timestamp: 1700003000 },
  { id: 5, name: "Epsilon Gadget", value: 39.99, category: "gadgets", timestamp: 1700004000 },
  { id: 6, name: "Zeta Widget", value: 14.99, category: "widgets", timestamp: 1700005000 },
  { id: 7, name: "Eta Tool", value: 79.99, category: "tools", timestamp: 1700006000 },
  { id: 8, name: "Theta Gadget", value: 59.99, category: "gadgets", timestamp: 1700007000 },
  { id: 9, name: "Iota Widget", value: 24.99, category: "widgets", timestamp: 1700008000 },
  { id: 10, name: "Kappa Tool", value: 149.99, category: "tools", timestamp: 1700009000 },
  { id: 11, name: "Lambda Widget", value: 34.99, category: "widgets", timestamp: 1700010000 },
  { id: 12, name: "Mu Gadget", value: 44.99, category: "gadgets", timestamp: 1700011000 },
];

// Simulated variable latency - sometimes fast, sometimes slow
let callCount = 0;

/**
 * Fetch all data items. Simulates network latency.
 * Every 3rd call takes >100ms (triggering the cache race condition).
 */
export async function fetchAllItems(): Promise<DataItem[]> {
  callCount++;

  // Every 3rd call is slow (>100ms) to trigger the cache race condition
  const delay = callCount % 3 === 0 ? 150 : 10;

  return new Promise((resolve) => {
    setTimeout(() => {
      resolve([...dataset]);
    }, delay);
  });
}

/**
 * Fetch items by category.
 */
export async function fetchItemsByCategory(category: string): Promise<DataItem[]> {
  const all = await fetchAllItems();
  return all.filter((item) => item.category === category);
}

/**
 * Fetch a single item by ID.
 */
export async function fetchItemById(id: number): Promise<DataItem | null> {
  // Single item fetch is always fast
  return new Promise((resolve) => {
    setTimeout(() => {
      const item = dataset.find((d) => d.id === id);
      resolve(item || null);
    }, 5);
  });
}

/**
 * Get the total count of items (used for cache validation).
 */
export function getExpectedItemCount(): number {
  return dataset.length;
}

// Reset call counter for testing
export function resetCallCount(): void {
  callCount = 0;
}
