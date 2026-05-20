import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api.js';

export default function Dashboard({ user }) {
  const [summary, setSummary] = useState(null);
  const [projects, setProjects] = useState([]);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    Promise.all([api.get('/dashboard'), api.get('/projects')])
      .then(([dashboardRes, projectsRes]) => {
        setSummary(dashboardRes.data);
        setProjects(projectsRes.data);
      })
      .catch(() => {
        navigate('/login');
      });
  }, [user, navigate]);

  const handleCreateProject = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects', { name, description });
      setMessage('Project created successfully');
      setName('');
      setDescription('');
      const projectsRes = await api.get('/projects');
      setProjects(projectsRes.data);
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to create project');
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="dashboard-page">
      <section className="summary-card">
        <h2>Dashboard</h2>
        {summary ? (
          <div className="summary-grid">
            <div>
              <strong>{summary.projectCount}</strong>
              <span>Projects</span>
            </div>
            <div>
              <strong>{summary.totalTasks}</strong>
              <span>Total Tasks</span>
            </div>
            <div>
              <strong>{summary.todo}</strong>
              <span>To Do</span>
            </div>
            <div>
              <strong>{summary.inProgress}</strong>
              <span>In Progress</span>
            </div>
            <div>
              <strong>{summary.done}</strong>
              <span>Done</span>
            </div>
            <div>
              <strong>{summary.overdue}</strong>
              <span>Overdue</span>
            </div>
          </div>
        ) : (
          <p>Loading summary...</p>
        )}
      </section>

      <section className="project-list">
        <h3>Your Projects</h3>
        {projects.length === 0 ? <p>No projects yet.</p> : null}
        <div className="cards-row">
          {projects.map((project) => (
            <Link to={`/projects/${project.id}`} key={project.id} className="project-card">
              <h4>{project.name}</h4>
              <p>{project.description || 'No description'}</p>
              <div className="meta-line">
                <span>{project.tasks.length} tasks</span>
                <span>{project.members.length} members</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="create-card">
        <h3>Create a project</h3>
        <form onSubmit={handleCreateProject}>
          <label>Project name</label>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
          <label>Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          <button type="submit">Create Project</button>
        </form>
        {message && <p className="info-text">{message}</p>}
      </section>
    </div>
  );
}
