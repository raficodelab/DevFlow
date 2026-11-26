import { apiRequest } from "./api";

// Frontend status to backend status
const statusToApi = {
  Planning: "PLANNED",
  "In Progress": "IN_PROGRESS",
  Completed: "COMPLETED",
  "On Hold": "ON_HOLD",
};

// Backend status to frontend status
const statusFromApi = {
  PLANNED: "Planning",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
  ON_HOLD: "On Hold",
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
function toApiProject(project) {
  const data = {};

  if (project.name !== undefined) {
    data.name = project.name;
  }

  if (project.description !== undefined) {
    data.description = project.description;
  }

  if (project.status !== undefined) {
    data.status = statusToApi[project.status];
  }

  if (project.priority !== undefined) {
    data.priority = priorityToApi[project.priority];
  }

  return data;
}

// Convert backend data into frontend format
function fromApiProject(project) {
  return {
    ...project,
    description: project.description ?? "",
    status: statusFromApi[project.status] ?? project.status,
    priority: priorityFromApi[project.priority] ?? project.priority,
    createdAt: project.createdAt
      ? project.createdAt.split("T")[0]
      : "",
  };
}

// 1. Get all projects
export async function fetchProjects(token) {
  const response = await apiRequest("/projects", {
    method: "GET",
    token,
  });

  return response.data.projects.map(fromApiProject);
}

// 2. Get single project
export async function fetchProjectById(id, token) {
  const response = await apiRequest(`/projects/${id}`, {
    method: "GET",
    token,
  });

  return fromApiProject(response.data.project);
}

// 3. Create project
export async function createProject(project, token) {
  const response = await apiRequest("/projects", {
    method: "POST",
    token,
    body: JSON.stringify(toApiProject(project)),
  });

  return fromApiProject(response.data.project);
}

// 4. Update project
export async function editProject(id, project, token) {
  const response = await apiRequest(`/projects/${id}`, {
    method: "PATCH",
    token,
    body: JSON.stringify(toApiProject(project)),
  });

  return fromApiProject(response.data.project);
}

// 5. Delete project
export async function removeProject(id, token) {
  return apiRequest(`/projects/${id}`, {
    method: "DELETE",
    token,
  });
}