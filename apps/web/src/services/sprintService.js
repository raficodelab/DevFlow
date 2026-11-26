import { apiRequest } from "./api";

// Convert backend response into frontend format
function fromApiSprint(sprint) {
  return {
    ...sprint,

    goal: sprint.goal ?? "",

    startDate: sprint.startDate
      ? sprint.startDate.split("T")[0]
      : "",

    endDate: sprint.endDate
      ? sprint.endDate.split("T")[0]
      : "",

    createdAt: sprint.createdAt
      ? sprint.createdAt.split("T")[0]
      : "",

    taskIds:
      sprint.taskIds ??
      sprint.tasks?.map((task) => task.id) ??
      [],

    totalTasks: sprint.totalTasks ?? 0,

    completedTasks: sprint.completedTasks ?? 0,

    progress: sprint.progress ?? 0,
  };
}

// Convert frontend data into backend format
function toApiSprint(sprint) {
  const data = {};

  if (sprint.name !== undefined) {
    data.name = sprint.name.trim();
  }

  if (sprint.goal !== undefined) {
    data.goal = sprint.goal?.trim() || null;
  }

  if (sprint.projectId !== undefined) {
    data.projectId = sprint.projectId;
  }

  if (sprint.startDate !== undefined) {
    data.startDate = sprint.startDate;
  }

  if (sprint.endDate !== undefined) {
    data.endDate = sprint.endDate;
  }

  if (sprint.taskIds !== undefined) {
    data.taskIds = [...new Set(sprint.taskIds)];
  }

  return data;
}

// 1. Fetch all sprints
export async function fetchSprints(token, projectId) {
  const query = projectId
    ? `?projectId=${encodeURIComponent(projectId)}`
    : "";

  const result = await apiRequest(`/sprints${query}`, {
    method: "GET",
    token,
  });

  return result.data.sprints.map(fromApiSprint);
}

// 2. Fetch single sprint
export async function fetchSprintById(id, token) {
  const result = await apiRequest(`/sprints/${id}`, {
    method: "GET",
    token,
  });

  return fromApiSprint(result.data.sprint);
}

// 3. Create sprint
export async function createSprint(sprint, token) {
  const result = await apiRequest("/sprints", {
    method: "POST",
    token,
    body: JSON.stringify(toApiSprint(sprint)),
  });

  return fromApiSprint(result.data.sprint);
}

// 4. Update sprint
export async function editSprint(id, sprint, token) {
  const result = await apiRequest(`/sprints/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(toApiSprint(sprint)),
  });

  return fromApiSprint(result.data.sprint);
}

// 5. Delete sprint
export async function removeSprint(id, token) {
  return apiRequest(`/sprints/${id}`, {
    method: "DELETE",
    token,
  });
}