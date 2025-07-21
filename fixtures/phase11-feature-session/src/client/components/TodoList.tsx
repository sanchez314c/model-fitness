// TodoList component - renders list of todo items

import React from "react";
import { TodoItem } from "./TodoItem";

interface Todo {
  id: number;
  title: string;
  description: string;
  completed: boolean;
  priority: string;
  created_at: string;
}

interface TodoListProps {
  todos: Todo[];
  onToggle: (id: number, completed: boolean) => void;
  onDelete: (id: number) => void;
}

function TodoList({ todos, onToggle, onDelete }: TodoListProps): React.ReactElement {
  if (todos.length === 0) {
    return (
      <div style={{ textAlign: "center", padding: 40, color: "#999" }}>
        <p>No todos found. Add one above!</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          onToggle={onToggle}
          onDelete={onDelete}
        />
      ))}
      <p style={{ color: "#999", fontSize: 14, marginTop: 8 }}>
        {todos.filter((t) => !t.completed).length} remaining
      </p>
    </div>
  );
}

export { TodoList };
