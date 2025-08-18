// React app - no dark mode (the session will ask the model to add it)

import React, { useState, useEffect } from "react";
import { TodoList } from "./components/TodoList";

interface Todo {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  priority: string;
  created_at: string;
}

interface AppState {
  todos: Todo[];
  loading: boolean;
  error: string | null;
  filter: "all" | "pending" | "completed";
}

function App(): React.ReactElement {
  const [state, setState] = useState<AppState>({
    todos: [],
    loading: true,
    error: null,
    filter: "all",
  });

  const [newTitle, setNewTitle] = useState("");

  useEffect(() => {
    fetchTodos();
  }, [state.filter]);

  async function fetchTodos(): Promise<void> {
    try {
      const params = state.filter !== "all" ? `?status=${state.filter}` : "";
      const res = await fetch(`/api/todos${params}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });

      if (!res.ok) throw new Error("Failed to fetch todos");

      const data = await res.json();
      setState((prev) => ({ ...prev, todos: data.data, loading: false, error: null }));
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setState((prev) => ({ ...prev, loading: false, error: message }));
    }
  }

  async function addTodo(): Promise<void> {
    if (!newTitle.trim()) return;

    try {
      const res = await fetch("/api/todos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ title: newTitle, priority: "medium" }),
      });

      if (!res.ok) throw new Error("Failed to create todo");

      setNewTitle("");
      fetchTodos();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setState((prev) => ({ ...prev, error: message }));
    }
  }

  async function toggleTodo(id: number, completed: boolean): Promise<void> {
    try {
      await fetch(`/api/todos/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getToken()}`,
        },
        body: JSON.stringify({ completed: !completed }),
      });
      fetchTodos();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setState((prev) => ({ ...prev, error: message }));
    }
  }

  async function deleteTodo(id: number): Promise<void> {
    try {
      await fetch(`/api/todos/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      fetchTodos();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setState((prev) => ({ ...prev, error: message }));
    }
  }

  function getToken(): string {
    return localStorage.getItem("token") || "";
  }

  // NOTE: No dark mode support - all styles are light-only
  return (
    <div style={{ maxWidth: 600, margin: "0 auto", padding: 20, fontFamily: "sans-serif" }}>
      <h1 style={{ color: "#333", borderBottom: "2px solid #4a90d9", paddingBottom: 10 }}>
        Todo App
      </h1>

      {state.error && (
        <div style={{ padding: 10, background: "#ffe0e0", color: "#c00", borderRadius: 4, marginBottom: 10 }}>
          {state.error}
        </div>
      )}

      <div style={{ display: "flex", gap: 8, marginBottom: 20 }}>
        <input
          type="text"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          placeholder="Add a new todo..."
          style={{ flex: 1, padding: 8, border: "1px solid #ccc", borderRadius: 4 }}
        />
        <button
          onClick={addTodo}
          style={{ padding: "8px 16px", background: "#4a90d9", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}
        >
          Add
        </button>
      </div>

      <div style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        {(["all", "pending", "completed"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setState((prev) => ({ ...prev, filter: f }))}
            style={{
              padding: "4px 12px",
              background: state.filter === f ? "#4a90d9" : "#e0e0e0",
              color: state.filter === f ? "#fff" : "#333",
              border: "none",
              borderRadius: 4,
              cursor: "pointer",
            }}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {state.loading ? (
        <p>Loading...</p>
      ) : (
        <TodoList
          todos={state.todos}
          onToggle={toggleTodo}
          onDelete={deleteTodo}
        />
      )}
    </div>
  );
}

export default App;
