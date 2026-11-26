import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "../auth/useAuth";

import {
  fetchProjects,
  createProject,
  editProject,
  removeProject,
} from "../../services/projectService";

// Shared project stores, separated by authenticated session
const stores = new Map();

const emptySnapshot = {
  projects: [],
  loading: false,
  error: null,
};

function createStore(token) {
  let state = {
    projects: [],
    loading: true,
    error: null,
  };

  let pendingRequest = null;
  let loaded = false;

  const listeners = new Set();

  function setState(updater) {
    state = updater(state);
    listeners.forEach((listener) => listener());
  }

  function subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
  }

  function getSnapshot() {
    return state;
  }

  async function loadProjects(force = false) {
    if (pendingRequest) return pendingRequest;
    if (loaded && !force) return state.projects;

    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
    }));

    pendingRequest = (async () => {
      try {
        const projects = await fetchProjects(token);

        loaded = true;

        setState(() => ({
          projects,
          loading: false,
          error: null,
        }));

        return projects;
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

  // Create project
  async function addProject(data) {
    const project = await createProject(data, token);

    setState((prev) => ({
      ...prev,
      projects: [project, ...prev.projects],
      error: null,
    }));

    return project;
  }

  // Update project
  async function updateProject(id, data) {
    const updatedProject = await editProject(id, data, token);

    setState((prev) => ({
      ...prev,
      projects: prev.projects.map((project) =>
        project.id === id ? updatedProject : project
      ),
      error: null,
    }));

    return updatedProject;
  }

  // Delete project
  async function deleteProject(id) {
    await removeProject(id, token);

    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter(
        (project) => project.id !== id
      ),
      error: null,
    }));
  }

  return {
    subscribe,
    getSnapshot,
    loadProjects,
    addProject,
    updateProject,
    deleteProject,
  };
}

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

// Main React hook
export function useProjects() {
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

    // Remove cached data belonging to previous sessions
    for (const key of stores.keys()) {
      if (key !== token) {
        stores.delete(key);
      }
    }

    store.loadProjects().catch(() => {
      // Error is already stored in shared state
    });
  }, [store, token]);

  return {
    projects: state.projects,
    loading: state.loading,
    error: state.error,

    addProject: store
      ? store.addProject
      : requireSession,

    updateProject: store
      ? store.updateProject
      : requireSession,

    deleteProject: store
      ? store.deleteProject
      : requireSession,

    refreshProjects: store
      ? () => store.loadProjects(true)
      : requireSession,
  };
}