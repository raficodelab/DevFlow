import { useMemo, useState } from "react";
import {
  FolderKanban,
  Plus,
  Search,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
} from "lucide-react";

import { useProjects } from "../features/projects/useProjects";
import "./ProjectsPage.css";

const emptyForm = {
  name: "",
  description: "",
  status: "Planning",
  priority: "Medium",
};

export default function ProjectsPage() {
  const {
    projects,
    loading,
    error,
    addProject,
    updateProject,
    deleteProject,
    refreshProjects,
  } = useProjects();

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  // Search and filter projects
  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const query = search.toLowerCase().trim();

      const matchesSearch =
        project.name.toLowerCase().includes(query) ||
        (project.description || "")
          .toLowerCase()
          .includes(query);

      const matchesStatus =
        filter === "All" || project.status === filter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, search, filter]);

  // Open create form
  function openCreateForm() {
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
    setActionError("");
    setShowForm(true);
  }

  // Open edit form
  function openEditForm(project) {
    setEditingId(project.id);

    setForm({
      name: project.name,
      description: project.description || "",
      status: project.status,
      priority: project.priority,
    });

    setFormError("");
    setActionError("");
    setShowForm(true);
  }

  // Close form
  function closeForm() {
    if (submitting) return;

    setShowForm(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError("");
  }

  // Create or update project
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setFormError("");

    if (form.name.trim().length < 3) {
      setFormError(
        "Project name must contain at least 3 characters."
      );
      return;
    }

    const projectData = {
      ...form,
      name: form.name.trim(),
      description: form.description.trim(),
    };

    setSubmitting(true);

    try {
      if (editingId) {
        await updateProject(editingId, projectData);
      } else {
        await addProject(projectData);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);
    } catch (error) {
      setFormError(
        error.message || "Failed to save project."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Delete project
  async function handleDelete(project) {
    if (deletingId) return;

    const confirmed = window.confirm(
      `Delete "${project.name}"? Its linked database tasks, sprints and memberships will also be deleted. This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(project.id);
    setActionError("");

    try {
      await deleteProject(project.id);
    } catch (error) {
      setActionError(
        error.message || "Failed to delete project."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // Retry failed fetch
  async function handleRetry() {
    try {
      await refreshProjects();
    } catch {
      // Error is handled by useProjects
    }
  }

  return (
    <div className="projects-page">

      {/* Page heading */}
      <div className="projects-heading">
        <div>
          <h1>Projects</h1>
          <p>
            Organize and manage your projects in one place.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={openCreateForm}
          disabled={loading || Boolean(error)}
        >
          <Plus size={18} />
          New Project
        </button>
      </div>

      {/* Search and filter */}
      <div className="projects-toolbar">
        <div className="projects-search">
          <Search size={19} />

          <input
            type="search"
            placeholder="Search projects..."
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
          aria-label="Filter projects by status"
        >
          <option value="All">All Statuses</option>
          <option value="Planning">Planning</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
          <option value="On Hold">On Hold</option>
        </select>
      </div>

      {/* Loading state */}
      {loading && (
        <div className="projects-empty" role="status">
          <LoaderCircle
            size={38}
            className="project-spinner"
          />

          <h2>Loading projects...</h2>
          <p>Fetching your projects from the database.</p>
        </div>
      )}

      {/* Fetch error */}
      {!loading && error && (
        <div className="projects-empty" role="alert">
          <h2>Unable to load projects</h2>
          <p>{error}</p>

          <button
            className="primary-btn"
            onClick={handleRetry}
          >
            Try Again
          </button>
        </div>
      )}

      {/* Action error */}
      {actionError && (
        <div className="project-error" role="alert">
          {actionError}
        </div>
      )}

      {/* Projects grid */}
      {!loading && !error && (
        <div className="projects-grid">
          {filteredProjects.map((project) => (
            <article
              className="project-card"
              key={project.id}
            >
              <div className="project-card-top">
                <span className="project-icon">
                  <FolderKanban size={23} />
                </span>

                <span className="project-status">
                  {project.status}
                </span>
              </div>

              <h2>{project.name}</h2>

              <p>
                {project.description ||
                  "No description provided."}
              </p>

              <div className="project-card-meta">
                <span>
                  Priority: {project.priority}
                </span>

                <span>{project.createdAt}</span>
              </div>

              <div className="project-card-actions">
                <button
                  onClick={() => openEditForm(project)}
                  disabled={Boolean(deletingId)}
                >
                  <Pencil size={16} />
                  Edit
                </button>

                <button
                  className="delete-btn"
                  onClick={() => handleDelete(project)}
                  disabled={Boolean(deletingId)}
                >
                  {deletingId === project.id ? (
                    <>
                      <LoaderCircle
                        size={16}
                        className="project-spinner"
                      />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Delete
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading &&
        !error &&
        filteredProjects.length === 0 && (
          <div className="projects-empty">
            <FolderKanban size={38} />

            <h2>No projects found</h2>

            <p>
              {projects.length === 0
                ? "Create your first project to get started."
                : "Try another search or filter."}
            </p>
          </div>
        )}

      {/* Create and edit modal */}
      {showForm && (
        <div className="project-modal-overlay">
          <div
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="project-form-title"
          >
            <div className="project-modal-heading">
              <h2 id="project-form-title">
                {editingId
                  ? "Edit Project"
                  : "Create Project"}
              </h2>

              <button
                aria-label="Close form"
                onClick={closeForm}
                disabled={submitting}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div className="project-error" role="alert">
                {formError}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="project-name">
                Project Name
              </label>

              <input
                id="project-name"
                required
                minLength={3}
                maxLength={100}
                disabled={submitting}
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
                placeholder="Enter project name"
              />

              <label htmlFor="project-description">
                Description
              </label>

              <textarea
                id="project-description"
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
                placeholder="Project description"
              />

              <label htmlFor="project-status">
                Status
              </label>

              <select
                id="project-status"
                value={form.status}
                disabled={submitting}
                onChange={(event) =>
                  setForm({
                    ...form,
                    status: event.target.value,
                  })
                }
              >
                <option>Planning</option>
                <option>In Progress</option>
                <option>Completed</option>
                <option>On Hold</option>
              </select>

              <label htmlFor="project-priority">
                Priority
              </label>

              <select
                id="project-priority"
                value={form.priority}
                disabled={submitting}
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

              <div className="project-form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={closeForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={submitting}
                >
                  {submitting ? (
                    <>
                      <LoaderCircle
                        size={16}
                        className="project-spinner"
                      />

                      {editingId
                        ? "Saving..."
                        : "Creating..."}
                    </>
                  ) : editingId ? (
                    "Save Changes"
                  ) : (
                    "Create Project"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}