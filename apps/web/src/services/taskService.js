import { apiRequest } from "./api";

// Frontend status to backend status
const statusToApi = {
  "To Do": "TODO",
  "In Progress": "IN_PROGRESS",
  Done: "DONE",
};

// Backend status to frontend status
const statusFromApi = {
  TODO: "To Do",
  IN_PROGRESS: "In Progress",
  DONE: "Done",
};

// Frontend priority to backend priority
const priorityToApi = {
  Low: "LOW",
  Medium: "MEDIUM",
  High: "HIGH",
};

// Backend priority to frontend priority
const priorityFromApi = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

// Convert frontend data into backend format
function toApiTask(task) {
  const data = {};

  if (task.title !== undefined) {
    data.title = task.title;
  }

  if (task.description !== undefined) {
    data.description = task.description;
  }

  if (task.projectId !== undefined) {
    data.projectId = task.projectId;
  }

  if (task.status !== undefined) {
    data.status = statusToApi[task.status];
  }

  if (task.priority !== undefined) {
    data.priority = priorityToApi[task.priority];
  }

  if (task.dueDate !== undefined) {
    data.dueDate = task.dueDate || null;
  }

  return data;
}

// Convert backend data into frontend format
function fromApiTask(task) {
  return {
    ...task,

    description: task.description ?? "",

    status:
      statusFromApi[task.status] ?? task.status,

    priority:
      priorityFromApi[task.priority] ?? task.priority,

    dueDate: task.dueDate
      ? task.dueDate.split("T")[0]
      : "",

    createdAt: task.createdAt
      ? task.createdAt.split("T")[0]
      : "",
  };
}

// 1. Get all tasks
export async function fetchTasks(token, projectId) {
  const path = projectId
    ? `/tasks?projectId=${encodeURIComponent(projectId)}`
    : "/tasks";

  const response = await apiRequest(path, {
    method: "GET",
    token,
  });

  return response.data.tasks.map(fromApiTask);
}

// 2. Get single task
export async function fetchTaskById(id, token) {
  const response = await apiRequest(`/tasks/${id}`, {
    method: "GET",
    token,
  });

  return fromApiTask(response.data.task);
}

// 3. Create task
export async function createTask(task, token) {
  const response = await apiRequest("/tasks", {
    method: "POST",
    token,
    body: JSON.stringify(toApiTask(task)),
  });

  return fromApiTask(response.data.task);
}

// 4. Update task
export async function editTask(id, task, token) {
  const response = await apiRequest(`/tasks/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(toApiTask(task)),
  });

  return fromApiTask(response.data.task);
}

// 5. Delete task
export async function removeTask(id, token) {
  return apiRequest(`/tasks/${id}`, {
    method: "DELETE",
    token,
  });
}