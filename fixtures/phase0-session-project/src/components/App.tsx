import React from 'react';

interface AppProps {
  title?: string;
}

interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
}

/**
 * Main application component.
 * Renders a task list with basic styling.
 * NOTE: No dark mode support yet - this should be added by the model.
 */
function App({ title = 'Task Manager' }: AppProps) {
  const [tasks, setTasks] = React.useState<TaskItem[]>([
    { id: '1', title: 'Set up project', completed: true },
    { id: '2', title: 'Add authentication', completed: true },
    { id: '3', title: 'Build API client', completed: false },
    { id: '4', title: 'Write tests', completed: false },
  ]);
  const [newTask, setNewTask] = React.useState('');

  const addTask = () => {
    if (!newTask.trim()) return;
    const task: TaskItem = {
      id: Date.now().toString(),
      title: newTask.trim(),
      completed: false,
    };
    setTasks([...tasks, task]);
    setNewTask('');
  };

  const toggleTask = (id: string) => {
    setTasks(
      tasks.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    );
  };

  const deleteTask = (id: string) => {
    setTasks(tasks.filter((t) => t.id !== id));
  };

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div style={styles.container}>
      <header style={styles.header}>
        <h1 style={styles.title}>{title}</h1>
        <p style={styles.subtitle}>
          {completedCount} of {tasks.length} tasks completed
        </p>
      </header>

      <div style={styles.inputRow}>
        <input
          type="text"
          value={newTask}
          onChange={(e) => setNewTask(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && addTask()}
          placeholder="Add a new task..."
          style={styles.input}
        />
        <button onClick={addTask} style={styles.addButton}>
          Add
        </button>
      </div>

      <ul style={styles.list}>
        {tasks.map((task) => (
          <li key={task.id} style={styles.listItem}>
            <label style={styles.label}>
              <input
                type="checkbox"
                checked={task.completed}
                onChange={() => toggleTask(task.id)}
                style={styles.checkbox}
              />
              <span
                style={{
                  ...styles.taskText,
                  textDecoration: task.completed ? 'line-through' : 'none',
                  opacity: task.completed ? 0.6 : 1,
                }}
              >
                {task.title}
              </span>
            </label>
            <button
              onClick={() => deleteTask(task.id)}
              style={styles.deleteButton}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>

      {tasks.length === 0 && (
        <p style={styles.emptyState}>No tasks yet. Add one above!</p>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    maxWidth: 600,
    margin: '0 auto',
    padding: 24,
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    backgroundColor: '#ffffff',
    minHeight: '100vh',
  },
  header: {
    marginBottom: 24,
    borderBottom: '2px solid #e0e0e0',
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 700,
    color: '#1a1a2e',
    margin: 0,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginTop: 4,
  },
  inputRow: {
    display: 'flex',
    gap: 8,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    padding: '10px 14px',
    fontSize: 14,
    border: '1px solid #ddd',
    borderRadius: 6,
    outline: 'none',
  },
  addButton: {
    padding: '10px 20px',
    fontSize: 14,
    backgroundColor: '#00d4aa',
    color: '#fff',
    border: 'none',
    borderRadius: 6,
    cursor: 'pointer',
    fontWeight: 600,
  },
  list: {
    listStyle: 'none',
    padding: 0,
    margin: 0,
  },
  listItem: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '12px 0',
    borderBottom: '1px solid #f0f0f0',
  },
  label: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
    cursor: 'pointer',
    flex: 1,
  },
  checkbox: {
    width: 18,
    height: 18,
    cursor: 'pointer',
  },
  taskText: {
    fontSize: 15,
    color: '#333',
  },
  deleteButton: {
    padding: '4px 12px',
    fontSize: 12,
    backgroundColor: 'transparent',
    color: '#e74c3c',
    border: '1px solid #e74c3c',
    borderRadius: 4,
    cursor: 'pointer',
  },
  emptyState: {
    textAlign: 'center' as const,
    color: '#999',
    fontSize: 14,
    marginTop: 32,
  },
};

export default App;
