import { useMemo, useState } from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  GripVertical,
  ListTodo,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useTasks } from "../features/tasks/useTasks";
import { useProjects } from "../features/projects/useProjects";

import "./ProjectsPage.css";
import "./TasksPage.css";

const statuses = ["To Do", "In Progress", "Done"];

const emptyForm = {
  title: "",
  description: "",
  projectId: "",
  status: "To Do",
  priority: "Medium",
  dueDate: "",
};

export default function TasksPage() {
  const {
    tasks,
    loading,
    error,
    addTask,
    updateTask,
    deleteTask,
    refreshTasks,
  } = useTasks();

  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
    refreshProjects,
  } = useProjects();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  // API operation states
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [movingId, setMovingId] = useState(null);

  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const isBusy =
    submitting ||
    deletingId !== null ||
    movingId !== null;

  // Search and filter tasks
  const filteredTasks = useMemo(() => {
    const query = search.trim().toLowerCase();

    return tasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(query) ||
        (task.description ?? "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        filter === "All" || task.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [tasks, search, filter]);

  // Open create form
  function openCreateForm() {
    setEditingId(null);
    setFormError("");
    setActionError("");

    setForm({
      ...emptyForm,
      projectId: projects[0]?.id ?? "",
    });

    setShowForm(true);
  }

  // Open edit form
  function openEditForm(task) {
    setEditingId(task.id);
    setFormError("");
    setActionError("");

    setForm({
      title: task.title,
      description: task.description ?? "",
      projectId: task.projectId,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ?? "",
    });

    setShowForm(true);
  }

  // Close modal
  function closeForm() {
    if (submitting) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  // Create or update task
  async function handleSubmit(event) {
    event.preventDefault();

    if (isBusy) return;

    setFormError("");
    setActionError("");

    const title = form.title.trim();

    if (title.length < 3) {
      setFormError(
        "Task title must contain at least 3 characters."
      );
      return;
    }

    if (!form.projectId) {
      setFormError("Please select a project.");
      return;
    }

    const data = {
      ...form,
      title,
      description: form.description.trim(),
    };

    try {
      setSubmitting(true);

      if (editingId) {
        await updateTask(editingId, data);
      } else {
        await addTask(data);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      // Refresh project task counts
      refreshProjects().catch(() => {});
    } catch (error) {
      setFormError(
        error.message || "Failed to save task."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Delete task
  async function handleDelete(task) {
    if (isBusy) return;

    const confirmed = window.confirm(
      `Delete "${task.title}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(task.id);
      setActionError("");

      await deleteTask(task.id);

      refreshProjects().catch(() => {});
    } catch (error) {
      setActionError(
        error.message || "Failed to delete task."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // Start dragging
  function handleDragStart(event, taskId) {
    if (isBusy || showForm) {
      event.preventDefault();
      return;
    }

    event.dataTransfer.setData("text/plain", taskId);
    event.dataTransfer.effectAllowed = "move";
  }

  // Drop task into another column
  async function handleDrop(event, status) {
    event.preventDefault();

    if (isBusy || showForm) return;

    const taskId =
      event.dataTransfer.getData("text/plain");

    const task = tasks.find(
      (item) => item.id === taskId
    );

    if (!task || task.status === status) return;

    try {
      setMovingId(taskId);
      setActionError("");

      await updateTask(taskId, { status });
    } catch (error) {
      setActionError(
        error.message || "Failed to move task."
      );
    } finally {
      setMovingId(null);
    }
  }

  // Get project name
  function getProjectName(projectId) {
    return (
      projects.find(
        (project) => project.id === projectId
      )?.name ??
      tasks.find(
        (task) => task.projectId === projectId
      )?.project?.name ??
      "Unknown Project"
    );
  }

  return (
    <div className="tasks-page">
      {/* Page heading */}
      <div className="tasks-heading">
        <div>
          <h1>Task Board</h1>
          <p>
            Manage your work using a Kanban workflow.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={openCreateForm}
          disabled={
            projects.length === 0 ||
            projectsLoading ||
            loading ||
            Boolean(error) ||
            Boolean(projectsError) ||
            isBusy
          }
        >
          <Plus size={18} />
          New Task
        </button>
      </div>

      {/* Search and filter */}
      <div className="tasks-toolbar">
        <div className="tasks-search">
          <Search size={18} />

          <input
            type="search"
            placeholder="Search tasks..."
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <select
          value={filter}
          onChange={(event) =>
            setFilter(event.target.value)
          }
          aria-label="Filter tasks by status"
        >
          <option value="All">All Statuses</option>

          {statuses.map((status) => (
            <option key={status}>{status}</option>
          ))}
        </select>
      </div>

      {/* Task API error */}
      {error && (
        <div className="task-api-error" role="alert">
          <AlertCircle size={18} />

          <span>{error}</span>

          <button
            className="secondary-btn"
            disabled={loading || isBusy}
            onClick={() =>
              refreshTasks().catch(() => {})
            }
          >
            Retry
          </button>
        </div>
      )}

      {/* Project API error */}
      {projectsError && (
        <div className="task-api-error" role="alert">
          <AlertCircle size={18} />

          <span>{projectsError}</span>

          <button
            className="secondary-btn"
            disabled={projectsLoading || isBusy}
            onClick={() =>
              refreshProjects().catch(() => {})
            }
          >
            Retry
          </button>
        </div>
      )}

      {/* Action error */}
      {actionError && (
        <div className="task-api-error" role="alert">
          <AlertCircle size={18} />

          <span>{actionError}</span>

          <button
            className="task-dismiss-btn"
            aria-label="Dismiss error"
            onClick={() => setActionError("")}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Loading state */}
      {(loading || projectsLoading) && (
        <div className="tasks-loading">
          <LoaderCircle
            size={25}
            className="task-spinner"
          />

          <p>Loading task board...</p>
        </div>
      )}

      {/* No projects */}
      {!projectsLoading &&
        !projectsError &&
        projects.length === 0 && (
          <p className="tasks-notice">
            Create a project first before adding tasks.
          </p>
        )}

      {/* Kanban Board */}
      {!loading && !projectsLoading && !error && (
        <div className="kanban-board">
          {statuses.map((status) => {
            const columnTasks = filteredTasks.filter(
              (task) => task.status === status
            );

            return (
              <section
                className="kanban-column"
                key={status}
                onDragOver={(event) =>
                  event.preventDefault()
                }
                onDrop={(event) =>
                  handleDrop(event, status)
                }
              >
                <div className="kanban-column-heading">
                  <h2>{status}</h2>
                  <span>{columnTasks.length}</span>
                </div>

                <div className="kanban-cards">
                  {columnTasks.map((task) => (
                    <article
                      className={`kanban-card ${
                        movingId === task.id ||
                        deletingId === task.id
                          ? "kanban-card-pending"
                          : ""
                      }`}
                      key={task.id}
                      draggable={!isBusy && !showForm}
                      onDragStart={(event) =>
                        handleDragStart(event, task.id)
                      }
                    >
                      <div className="kanban-card-top">
                        {movingId === task.id ? (
                          <LoaderCircle
                            size={17}
                            className="task-spinner"
                          />
                        ) : (
                          <GripVertical size={17} />
                        )}

                        <span
                          className={`priority-badge priority-${task.priority.toLowerCase()}`}
                        >
                          {task.priority}
                        </span>
                      </div>

                      <h3>{task.title}</h3>

                      <p>
                        {task.description ||
                          "No description"}
                      </p>

                      <div className="kanban-card-meta">
                        <span>
                          {getProjectName(task.projectId)}
                        </span>

                        <small>
                          {task.dueDate || "No due date"}
                        </small>
                      </div>

                      <div className="kanban-card-actions">
                        <button
                          disabled={isBusy || projectsLoading}
                          onClick={() =>
                            openEditForm(task)
                          }
                        >
                          <Pencil size={15} />
                          Edit
                        </button>

                        <button
                          className="delete-btn"
                          disabled={isBusy}
                          onClick={() =>
                            handleDelete(task)
                          }
                        >
                          {deletingId === task.id ? (
                            <LoaderCircle
                              size={15}
                              className="task-spinner"
                            />
                          ) : (
                            <Trash2 size={15} />
                          )}

                          {deletingId === task.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </article>
                  ))}

                  {columnTasks.length === 0 && (
                    <div className="kanban-empty">
                      <ListTodo size={24} />
                      <p>No tasks</p>
                    </div>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {showForm && (
        <div className="project-modal-overlay">
          <div
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="task-form-title"
          >
            <div className="project-modal-heading">
              <h2 id="task-form-title">
                {editingId
                  ? "Edit Task"
                  : "Create Task"}
              </h2>

              <button
                aria-label="Close form"
                disabled={submitting}
                onClick={closeForm}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div
                className="task-api-error"
                role="alert"
              >
                <AlertCircle size={18} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="task-title">
                Task Title
              </label>

              <input
                id="task-title"
                required
                minLength={3}
                maxLength={120}
                disabled={submitting}
                value={form.title}
                onChange={(event) =>
                  setForm({
                    ...form,
                    title: event.target.value,
                  })
                }
              />

              <label htmlFor="task-description">
                Description
              </label>

              <textarea
                id="task-description"
                rows={3}
                maxLength={1000}
                disabled={submitting}
                value={form.description}
                onChange={(event) =>
                  setForm({
                    ...form,
                    description: event.target.value,
                  })
                }
              />

              <label htmlFor="task-project">
                Project
              </label>

              <select
                id="task-project"
                required
                disabled={submitting}
                value={form.projectId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    projectId: event.target.value,
                  })
                }
              >
                <option value="">
                  Select Project
                </option>

                {projects.map((project) => (
                  <option
                    key={project.id}
                    value={project.id}
                  >
                    {project.name}
                  </option>
                ))}
              </select>

              <label htmlFor="task-status">
                Status
              </label>

              <select
                id="task-status"
                disabled={submitting}
                value={form.status}
                onChange={(event) =>
                  setForm({
                    ...form,
                    status: event.target.value,
                  })
                }
              >
                {statuses.map((status) => (
                  <option key={status}>
                    {status}
                  </option>
                ))}
              </select>

              <label htmlFor="task-priority">
                Priority
              </label>

              <select
                id="task-priority"
                disabled={submitting}
                value={form.priority}
                onChange={(event) =>
                  setForm({
                    ...form,
                    priority: event.target.value,
                  })
                }
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>

              <label htmlFor="task-due-date">
                Due Date
              </label>

              <input
                id="task-due-date"
                type="date"
                disabled={submitting}
                value={form.dueDate}
                onChange={(event) =>
                  setForm({
                    ...form,
                    dueDate: event.target.value,
                  })
                }
              />

              <div className="project-form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  disabled={submitting}
                  onClick={closeForm}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={submitting}
                >
                  {submitting && (
                    <LoaderCircle
                      size={17}
                      className="task-spinner"
                    />
                  )}

                  {submitting
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Create Task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}