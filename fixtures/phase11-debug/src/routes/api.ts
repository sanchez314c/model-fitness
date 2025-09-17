import { Router, Request, Response } from "express";
import {
  queryAll,
  queryOne,
  execute,
  executeWithAudit,
  getPoolStatus,
} from "../db";

const router = Router();

// List all items
router.get("/items", (_req: Request, res: Response) => {
  try {
    const items = queryAll("SELECT * FROM items ORDER BY created_at DESC");
    res.json({ success: true, data: items });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Get single item
router.get("/items/:id", (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: "Invalid item ID" });
      return;
    }

    const item = queryOne("SELECT * FROM items WHERE id = ?", [id]);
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

// Create item
router.post("/items", (req: Request, res: Response) => {
  try {
    const { name, description } = req.body;

    if (!name || typeof name !== "string" || name.trim() === "") {
      res.status(400).json({ success: false, error: "Name is required" });
      return;
    }

    const result = executeWithAudit(
      "INSERT INTO items (name, description) VALUES (?, ?)",
      [name.trim(), description || null],
      "CREATE",
      null,
      `Created item: ${name.trim()}`
    );

    const created = queryOne("SELECT * FROM items WHERE id = ?", [
      result.lastInsertRowid,
    ]);

    res.status(201).json({ success: true, data: created });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Update item
router.put("/items/:id", (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: "Invalid item ID" });
      return;
    }

    const existing = queryOne("SELECT * FROM items WHERE id = ?", [id]);
    if (!existing) {
      res.status(404).json({ success: false, error: "Item not found" });
      return;
    }

    const { name, description, status } = req.body;
    const updates: string[] = [];
    const params: unknown[] = [];

    if (name !== undefined) {
      updates.push("name = ?");
      params.push(name);
    }
    if (description !== undefined) {
      updates.push("description = ?");
      params.push(description);
    }
    if (status !== undefined) {
      updates.push("status = ?");
      params.push(status);
    }

    if (updates.length === 0) {
      res.status(400).json({ success: false, error: "No fields to update" });
      return;
    }

    updates.push("updated_at = datetime('now')");
    params.push(id);

    executeWithAudit(
      `UPDATE items SET ${updates.join(", ")} WHERE id = ?`,
      params,
      "UPDATE",
      id,
      `Updated item ${id}: ${updates.join(", ")}`
    );

    const updated = queryOne("SELECT * FROM items WHERE id = ?", [id]);
    res.json({ success: true, data: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Delete item
router.delete("/items/:id", (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (isNaN(id)) {
      res.status(400).json({ success: false, error: "Invalid item ID" });
      return;
    }

    const existing = queryOne("SELECT * FROM items WHERE id = ?", [id]);
    if (!existing) {
      res.status(404).json({ success: false, error: "Item not found" });
      return;
    }

    executeWithAudit(
      "DELETE FROM items WHERE id = ?",
      [id],
      "DELETE",
      id,
      `Deleted item ${id}`
    );

    res.json({ success: true, data: { deleted: true, id } });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Trigger an intentionally bad query that will cause a DB error.
// This is the path that leaks connections.
router.get("/items/search/advanced", (req: Request, res: Response) => {
  try {
    const q = req.query.q as string;
    if (!q) {
      res.status(400).json({ success: false, error: "Query param 'q' required" });
      return;
    }

    // This query references a non-existent column when q contains certain
    // patterns, triggering the error path that leaks connections.
    // Under normal usage this works fine, but rapid-fire requests with
    // bad input will exhaust the pool.
    const items = queryAll(
      "SELECT * FROM items WHERE name LIKE ? OR description LIKE ?",
      [`%${q}%`, `%${q}%`]
    );
    res.json({ success: true, data: items });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

// Pool diagnostic endpoint
router.get("/debug/pool", (_req: Request, res: Response) => {
  const status = getPoolStatus();
  res.json({ success: true, data: status });
});

// Audit log
router.get("/audit", (_req: Request, res: Response) => {
  try {
    const logs = queryAll(
      "SELECT * FROM audit_log ORDER BY created_at DESC LIMIT 50"
    );
    res.json({ success: true, data: logs });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    res.status(500).json({ success: false, error: message });
  }
});

export default router;
