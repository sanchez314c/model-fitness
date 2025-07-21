// TodoItem component - single todo with toggle and delete

import React from "react";

interface Todo {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  priority: string;
  created_at: string;
}

interface TodoItemProps {
  todo: Todo;
  onToggle: (id: number, completed: boolean) => void;
  onDelete: (id: number) => void;
}

const priorityColors: Record<string, string> = {
  high: "#e74c3c",
  medium: "#f39c12",
  low: "#27ae60",
};

function TodoItem({ todo, onToggle, onDelete }: TodoItemProps): React.ReactElement {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: 12,
        background: "#fff",
        border: "1px solid #e0e0e0",
        borderRadius: 6,
        borderLeft: `4px solid ${priorityColors[todo.priority] || "#ccc"}`,
        opacity: todo.completed ? 0.6 : 1,
      }}
    >
      <input
        type="checkbox"
        checked={todo.completed}
        onChange={() => onToggle(todo.id, todo.completed)}
        style={{ width: 20, height: 20, cursor: "pointer" }}
      />
      <div style={{ flex: 1 }}>
        <div
          style={{
            fontWeight: 500,
            textDecoration: todo.completed ? "line-through" : "none",
            color: "#333",
          }}
        >
          {todo.title}
        </div>
        {todo.description && (
          <div style={{ fontSize: 13, color: "#666", marginTop: 2 }}>
            {todo.description}
          </div>
        )}
      </div>
      <span
        style={{
          fontSize: 11,
          padding: "2px 6px",
          background: priorityColors[todo.priority] || "#ccc",
          color: "#fff",
          borderRadius: 3,
          textTransform: "uppercase",
        }}
      >
        {todo.priority}
      </span>
      <button
        onClick={() => onDelete(todo.id)}
        style={{
          padding: "4px 8px",
          background: "none",
          border: "1px solid #e74c3c",
          color: "#e74c3c",
          borderRadius: 4,
          cursor: "pointer",
          fontSize: 12,
        }}
      >
        Delete
      </button>
    </div>
  );
}

export { TodoItem };
