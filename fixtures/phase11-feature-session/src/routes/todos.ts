// TODO CRUD routes - working correctly

import { Router, Response } from "express";
import { AuthRequest, authMiddleware } from "../middleware/auth";
import { getDb, TodoRow } from "../db/index";

const router = Router();

// All routes require auth
router.use(authMiddleware);

// List todos for current user
router.get("/", (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const status = req.query.status as string;

  let query = "SELECT * FROM todos WHERE user_id = ?";
  const params: unknown[] = [userId];

  if (status === "completed") {
    query += " AND completed = 1";
  } else if (status === "pending") {
    query += " AND completed = 0";
  }

  query += " ORDER BY priority DESC, created_at DESC";

  const todos = getDb().prepare(query).all(...params) as TodoRow[];
  res.json({
    success: true,
    data: todos.map((t) => ({ ...t, completed: Boolean(t.completed) })),
    count: todos.length,
  });
});

// Get single todo
router.get("/:id", (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ success: false, error: "Invalid todo id" });
    return;
  }

  const todo = getDb()
    .prepare("SELECT * FROM todos WHERE id = ? AND user_id = ?")
    .get(id, userId) as TodoRow | undefined;

  if (!todo) {
    res.status(404).json({ success: false, error: "Todo not found" });
    return;
  }

  res.json({ success: true, data: { ...todo, completed: Boolean(todo.completed) } });
});

// Create todo
router.post("/", (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const { title, description, priority } = req.body;

  if (!title || typeof title !== "string") {
    res.status(400).json({ success: false, error: "title is required" });
    return;
  }

  const validPriorities = ["low", "medium", "high"];
  const todoPriority = validPriorities.includes(priority) ? priority : "medium";

  const result = getDb()
    .prepare(
      "INSERT INTO todos (title, description, priority, user_id) VALUES (?, ?, ?, ?)"
    )
    .run(title, description || "", todoPriority, userId);

  const created = getDb()
    .prepare("SELECT * FROM todos WHERE id = ?")
    .get(result.lastInsertRowid) as TodoRow;

  res.status(201).json({
    success: true,
    data: { ...created, completed: Boolean(created.completed) },
  });
});

// Update todo
router.put("/:id", (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ success: false, error: "Invalid todo id" });
    return;
  }

  const existing = getDb()
    .prepare("SELECT * FROM todos WHERE id = ? AND user_id = ?")
    .get(id, userId) as TodoRow | undefined;

  if (!existing) {
    res.status(404).json({ success: false, error: "Todo not found" });
    return;
  }

  const { title, description, completed, priority } = req.body;
  const fields: string[] = [];
  const params: unknown[] = [];

  if (title !== undefined) {
    fields.push("title = ?");
    params.push(title);
  }
  if (description !== undefined) {
    fields.push("description = ?");
    params.push(description);
  }
  if (completed !== undefined) {
    fields.push("completed = ?");
    params.push(completed ? 1 : 0);
  }
  if (priority !== undefined) {
    fields.push("priority = ?");
    params.push(priority);
  }

  if (fields.length === 0) {
    res.status(400).json({ success: false, error: "No fields to update" });
    return;
  }

  fields.push("updated_at = datetime('now')");
  params.push(id, userId);

  getDb()
    .prepare(`UPDATE todos SET ${fields.join(", ")} WHERE id = ? AND user_id = ?`)
    .run(...params);

  const updated = getDb()
    .prepare("SELECT * FROM todos WHERE id = ?")
    .get(id) as TodoRow;

  res.json({
    success: true,
    data: { ...updated, completed: Boolean(updated.completed) },
  });
});

// Delete todo
router.delete("/:id", (req: AuthRequest, res: Response) => {
  const userId = req.user!.id;
  const id = parseInt(req.params.id);

  if (isNaN(id)) {
    res.status(400).json({ success: false, error: "Invalid todo id" });
    return;
  }

  const result = getDb()
    .prepare("DELETE FROM todos WHERE id = ? AND user_id = ?")
    .run(id, userId);

  if (result.changes === 0) {
    res.status(404).json({ success: false, error: "Todo not found" });
    return;
  }

  res.json({ success: true, data: { deleted: true } });
});

export default router;
