import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import api from '../api.js';

export default function ProjectPage({ user }) {
  const { projectId } = useParams();
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [form, setForm] = useState({ title: '', description: '', dueDate: '', assigneeId: '', status: 'TODO' });
  const [memberEmail, setMemberEmail] = useState('');
  const [memberRole, setMemberRole] = useState('MEMBER');
  const [message, setMessage] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    const loadProject = async () => {
      try {
        const [projectRes, tasksRes, membersRes] = await Promise.all([
          api.get(`/projects/${projectId}`),
          api.get(`/projects/${projectId}/tasks`),
          api.get(`/projects/${projectId}/members`),
        ]);
        setProject(projectRes.data);
        setTasks(tasksRes.data);
        setMembers(membersRes.data);
      } catch (err) {
        navigate('/');
      }
    };
    loadProject();
  }, [projectId, user, navigate]);

  const isAdmin = project?.members?.find((member) => member.userId === user?.id)?.role === 'ADMIN';

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/tasks`, {
        ...form,
        assigneeId: form.assigneeId || null,
      });
      setMessage('Task created successfully');
      setForm({ title: '', description: '', dueDate: '', assigneeId: '', status: 'TODO' });
      const tasksRes = await api.get(`/projects/${projectId}/tasks`);
      setTasks(tasksRes.data);
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to create task');
    }
  };

  const handleAssignMember = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/projects/${projectId}/members`, { email: memberEmail, role: memberRole });
      setMemberEmail('');
      const membersRes = await api.get(`/projects/${projectId}/members`);
      setMembers(membersRes.data);
      setMessage('Member added/updated');
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to add member');
    }
  };

  const handleUpdateTaskStatus = async (taskId, status) => {
    try {
      await api.put(`/projects/${projectId}/tasks/${taskId}`, { status });
      const tasksRes = await api.get(`/projects/${projectId}/tasks`);
      setTasks(tasksRes.data);
    } catch (err) {
      setMessage(err.response?.data?.error || 'Unable to update task');
    }
  };

  if (!project) {
    return <div className="page-empty">Loading project...</div>;
  }

  return (
    <div className="project-page">
      <div className="project-header">
        <Link to="/">← Back</Link>
        <div>
          <h2>{project.name}</h2>
          <p>{project.description || 'No description yet.'}</p>
        </div>
      </div>

      <section className="project-detail-row">
        <div className="task-board">
          <h3>Tasks</h3>
          <div className="task-table">
            {tasks.length === 0 ? <p>No tasks yet.</p> : null}
            {tasks.map((task) => (
              <div key={task.id} className="task-card">
                <div>
                  <strong>{task.title}</strong>
                  <span>{task.status.replace('_', ' ')}</span>
                </div>
                <p>{task.description}</p>
                <div className="task-meta">
                  <span>Assignee: {task.assignee?.name || 'Unassigned'}</span>
                  <span>Due: {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : 'None'}</span>
                </div>
                <div className="task-actions">
                  <button onClick={() => handleUpdateTaskStatus(task.id, 'TODO')}>TODO</button>
                  <button onClick={() => handleUpdateTaskStatus(task.id, 'IN_PROGRESS')}>In Progress</button>
                  <button onClick={() => handleUpdateTaskStatus(task.id, 'DONE')}>Done</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="side-panel">
          <div className="card">
            <h4>Members</h4>
            <ul>
              {members.map((member) => (
                <li key={member.id}>
                  {member.user.name} <span>({member.role.toLowerCase()})</span>
                </li>
              ))}
            </ul>
          </div>

          {isAdmin && (
            <div className="card">
              <h4>Add member</h4>
              <form onSubmit={handleAssignMember}>
                <label>Email</label>
                <input value={memberEmail} onChange={(e) => setMemberEmail(e.target.value)} required />
                <label>Role</label>
                <select value={memberRole} onChange={(e) => setMemberRole(e.target.value)}>
                  <option value="MEMBER">Member</option>
                  <option value="ADMIN">Admin</option>
                </select>
                <button type="submit">Add or update</button>
              </form>
            </div>
          )}

          <div className="card">
            <h4>Create task</h4>
            <form onSubmit={handleCreateTask}>
              <label>Title</label>
              <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              <label>Description</label>
              <textarea value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <label>Assignee</label>
              <select value={form.assigneeId} onChange={(e) => setForm({ ...form, assigneeId: e.target.value })}>
                <option value="">Unassigned</option>
                {members.map((member) => (
                  <option key={member.user.id} value={member.user.id}>{member.user.name}</option>
                ))}
              </select>
              <label>Due date</label>
              <input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
              <label>Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="TODO">TODO</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="DONE">Done</option>
              </select>
              <button type="submit">Create task</button>
            </form>
          </div>
        </div>
      </section>

      {message && <p className="info-text">{message}</p>}
    </div>
  );
}
