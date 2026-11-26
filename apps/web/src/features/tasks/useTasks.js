import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "../auth/useAuth";

import {
  fetchTasks,
  createTask,
  editTask,
  removeTask,
} from "../../services/taskService";

// Shared stores for authenticated sessions
const stores = new Map();

const emptySnapshot = {
  tasks: [],
  loading: false,
  error: null,
};

function createStore(token) {
  let state = {
    tasks: [],
    loading: true,
    error: null,
  };

  let pendingRequest = null;
  let loaded = false;

  const listeners = new Set();

  // Update shared state
  function setState(updater) {
    state = updater(state);

    listeners.forEach((listener) => listener());
  }

  // Subscribe components to state changes
  function subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
  }

  function getSnapshot() {
    return state;
  }

  // 1. Load tasks from backend
  async function loadTasks(force = false) {
    if (pendingRequest) {
      return pendingRequest;
    }

    if (loaded && !force) {
      return state.tasks;
    }

    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
    }));

    pendingRequest = (async () => {
      try {
        const tasks = await fetchTasks(token);

        loaded = true;

        setState(() => ({
          tasks,
          loading: false,
          error: null,
        }));

        return tasks;
      } catch (error) {
        setState((prev) => ({
          ...prev,
          loading: false,
          error: error.message,
        }));

        throw error;
      } finally {
        pendingRequest = null;
      }
    })();

    return pendingRequest;
  }

  // 2. Create task
  async function addTask(data) {
    if (pendingRequest) {
      await pendingRequest;
    }

    const task = await createTask(data, token);

    setState((prev) => ({
      ...prev,
      tasks: [task, ...prev.tasks],
      error: null,
    }));

    return task;
  }

  // 3. Update task
  async function updateTask(id, data) {
    if (pendingRequest) {
      await pendingRequest;
    }

    const updatedTask = await editTask(id, data, token);

    setState((prev) => ({
      ...prev,

      tasks: prev.tasks.map((task) =>
        task.id === id ? updatedTask : task
      ),

      error: null,
    }));

    return updatedTask;
  }

  // 4. Delete task
  async function deleteTask(id) {
    if (pendingRequest) {
      await pendingRequest;
    }

    await removeTask(id, token);

    setState((prev) => ({
      ...prev,

      tasks: prev.tasks.filter(
        (task) => task.id !== id
      ),

      error: null,
    }));
  }

  return {
    subscribe,
    getSnapshot,
    loadTasks,
    addTask,
    updateTask,
    deleteTask,
  };
}

// Get or create a store for the current session
function getStore(token) {
  if (!stores.has(token)) {
    stores.set(token, createStore(token));
  }

  return stores.get(token);
}

function emptySubscribe() {
  return () => {};
}

function getEmptySnapshot() {
  return emptySnapshot;
}

function requireSession() {
  throw new Error("Authentication required");
}

// Main Tasks Hook
export function useTasks() {
  const { token } = useAuth();

  const store = token ? getStore(token) : null;

  const state = useSyncExternalStore(
    store ? store.subscribe : emptySubscribe,
    store ? store.getSnapshot : getEmptySnapshot
  );

  useEffect(() => {
    if (!store) {
      stores.clear();
      return;
    }

    // Remove stores belonging to previous sessions
    for (const key of stores.keys()) {
      if (key !== token) {
        stores.delete(key);
      }
    }

    store.loadTasks().catch(() => {});
  }, [store, token]);

  return {
    tasks: state.tasks,

    loading: state.loading,

    error: state.error,

    addTask: store
      ? store.addTask
      : requireSession,

    updateTask: store
      ? store.updateTask
      : requireSession,

    deleteTask: store
      ? store.deleteTask
      : requireSession,

    refreshTasks: store
      ? () => store.loadTasks(true)
      : requireSession,
  };
}