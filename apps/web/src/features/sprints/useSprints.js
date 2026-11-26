import { useEffect, useSyncExternalStore } from "react";

import { useAuth } from "../auth/useAuth";

import {
  fetchSprints,
  createSprint,
  editSprint,
  removeSprint,
} from "../../services/sprintService";

// Shared stores for authenticated sessions
const stores = new Map();

const emptySnapshot = {
  sprints: [],
  loading: false,
  error: null,
};

// Create sprint store
function createStore(token) {
  let state = {
    sprints: [],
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

  // Subscribe components
  function subscribe(listener) {
    listeners.add(listener);

    return () => listeners.delete(listener);
  }

  // Return current state
  function getSnapshot() {
    return state;
  }

  // 1. Load sprints from backend
  async function loadSprints(force = false) {
    if (pendingRequest) {
      return pendingRequest;
    }

    if (loaded && !force) {
      return state.sprints;
    }

    setState((prev) => ({
      ...prev,
      loading: true,
      error: null,
    }));

    pendingRequest = (async () => {
      try {
        const sprints = await fetchSprints(token);

        loaded = true;

        setState(() => ({
          sprints,
          loading: false,
          error: null,
        }));

        return sprints;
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

  // 2. Create sprint
  async function addSprint(data) {
    if (pendingRequest) {
      await pendingRequest;
    }

    const sprint = await createSprint(data, token);

    setState((prev) => ({
      ...prev,
      sprints: [sprint, ...prev.sprints],
      error: null,
    }));

    return sprint;
  }

  // 3. Update sprint
  async function updateSprint(id, data) {
    if (pendingRequest) {
      await pendingRequest;
    }

    const updatedSprint = await editSprint(
      id,
      data,
      token
    );

    setState((prev) => ({
      ...prev,

      sprints: prev.sprints.map((sprint) =>
        sprint.id === id ? updatedSprint : sprint
      ),

      error: null,
    }));

    return updatedSprint;
  }

  // 4. Delete sprint
  async function deleteSprint(id) {
    if (pendingRequest) {
      await pendingRequest;
    }

    await removeSprint(id, token);

    setState((prev) => ({
      ...prev,

      sprints: prev.sprints.filter(
        (sprint) => sprint.id !== id
      ),

      error: null,
    }));
  }

  return {
    subscribe,
    getSnapshot,
    loadSprints,
    addSprint,
    updateSprint,
    deleteSprint,
  };
}

// Get store for current session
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

// Main custom hook
export function useSprints() {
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

    // Remove stores from previous sessions
    for (const key of stores.keys()) {
      if (key !== token) {
        stores.delete(key);
      }
    }

    store.loadSprints().catch(() => {});
  }, [store, token]);

  return {
    sprints: state.sprints,

    loading: state.loading,

    error: state.error,

    addSprint: store
      ? store.addSprint
      : requireSession,

    updateSprint: store
      ? store.updateSprint
      : requireSession,

    deleteSprint: store
      ? store.deleteSprint
      : requireSession,

    refreshSprints: store
      ? () => store.loadSprints(true)
      : requireSession,
  };
}