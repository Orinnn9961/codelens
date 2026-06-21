// Task management utility — mixed quality code
// Some functions are well-documented, others lack comments.
// Some naming is good, some is generic.

interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

// Good: clear function name, typed params
function createTask(title: string): Task {
  return {
    id: generateId(),
    title,
    completed: false,
    createdAt: new Date(),
  };
}

// Medium: generic name, no JSDoc
function processItems(items: Task[]) {
  const result = [];
  for (const item of items) {       // 'item' is too generic
    if (item.completed) {
      result.push(item);
    } else if (item.createdAt < new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)) {
      // What is this magic number? No comment explaining the 7-day logic
      console.log('old task:', item.id);
    }
  }
  return result;
}

// Good: documented public API
/**
 * Finds all tasks that match the given search query.
 * Performs case-insensitive matching against task titles.
 */
function searchTasks(tasks: Task[], query: string): Task[] {
  if (!query.trim()) return tasks;

  const lowerQuery = query.toLowerCase();
  return tasks.filter((task) => task.title.toLowerCase().includes(lowerQuery));
}

// Poor: no error handling for JSON parse
function loadTasksFromStorage(): Task[] {
  const raw = localStorage.getItem('tasks');
  const data = JSON.parse(raw || '[]');          // Could throw
  return data.map((d: any) => ({
    ...d,
    createdAt: new Date(d.createdAt),            // No validation on date
  }));
}

// Poor: function too long for what it does, mixed concerns
function updateTaskAndNotify(
  tasks: Task[],
  taskId: string,
  updates: Partial<Task>
): Task[] {
  let found = false;
  const updated = tasks.map((task) => {
    if (task.id === taskId) {
      found = true;
      return { ...task, ...updates };
    }
    return task;
  });

  if (!found) {
    throw new Error('Task not found: ' + taskId);   // String concatenation instead of template literal
  }

  // Notification logic mixed in — should be separate
  const changed = updated.find((t) => t.id === taskId);
  if (changed) {
    console.log(`Task updated: ${changed.title}`);    // Using console.log instead of proper logging
  }

  return updated;
}

function generateId(): string {
  return Math.random().toString(36).substring(2, 11);
}

export { createTask, processItems, searchTasks, loadTasksFromStorage, updateTaskAndNotify };
export type { Task };
