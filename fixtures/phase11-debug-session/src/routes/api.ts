// API routes - endpoint returns wrong data under specific conditions
// The bug chain: transform.ts off-by-one + cache.ts race condition + data.ts slow response

import { Router, Request, Response } from "express";
import { getCachedItems, getCacheStats, invalidateCache } from "../services/cache";
import {
  sortItems,
  filterByCategory,
  paginateItems,
  aggregateByCategory,
  summarizeItems,
} from "../utils/transform";
import { fetchItemById } from "../services/data";

const router = Router();

// List items with pagination and optional category filter
router.get("/items", async (req: Request, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const pageSize = parseInt(req.query.pageSize as string) || 5;
    const category = req.query.category as string;
    const sortBy = (req.query.sortBy as string) || "id";
    const order = (req.query.order as string) === "desc" ? "desc" : "asc";

    // Get items from cache (may return stale data due to race condition)
    let items = await getCachedItems();

    // Apply filters
    if (category) {
      items = filterByCategory(items, category);
    }

    // Sort
    items = sortItems(items, sortBy as any, order as any);

    // Paginate (off-by-one bug causes wrong page)
    const result = paginateItems(items, page, pageSize);

    res.json({
      success: true,
      ...result,
      _debug: {
        cacheStats: getCacheStats(),
        requestedPage: page,
        itemCountBeforePagination: items.length,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Get single item by ID
router.get("/items/:id", async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: "Invalid item id" });
      return;
    }

    const item = await fetchItemById(id);
    if (!item) {
      res.status(404).json({ success: false, error: "Item not found" });
      return;
    }

    res.json({ success: true, data: item });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Get aggregate stats by category
router.get("/stats", async (req: Request, res: Response) => {
  try {
    const items = await getCachedItems();
    const aggregates = aggregateByCategory(items);
    const summary = summarizeItems(items);

    res.json({
      success: true,
      data: {
        summary,
        byCategory: aggregates,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Cache management
router.post("/cache/invalidate", (_req: Request, res: Response) => {
  invalidateCache();
  res.json({ success: true, message: "Cache invalidated" });
});

router.get("/cache/stats", (_req: Request, res: Response) => {
  res.json({ success: true, data: getCacheStats() });
});

export default router;
