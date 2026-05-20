const express = require('express');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

const ensureMember = async (projectId, userId) => {
  return prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId: Number(projectId), userId: Number(userId) } },
  });
};

const ensureAdmin = async (projectId, userId) => {
  const membership = await ensureMember(projectId, userId);
  return membership && membership.role === 'ADMIN';
};

router.use(authMiddleware);

router.post('/', async (req, res) => {
  const { name, description } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'Project name is required' });
  }

  const project = await prisma.project.create({
    data: {
      name,
      description,
      members: {
        create: {
          user: { connect: { id: req.user.id } },
          role: 'ADMIN',
        },
      },
    },
  });

  res.json(project);
});

router.get('/', async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: {
      members: { include: { user: true } },
      tasks: true,
    },
  });
  res.json(projects);
});

router.get('/:id', async (req, res) => {
  const { id } = req.params;
  const membership = await ensureMember(id, req.user.id);
  if (!membership) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const project = await prisma.project.findUnique({
    where: { id: Number(id) },
    include: {
      members: { include: { user: true } },
      tasks: { include: { assignee: true } },
    },
  });

  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  res.json(project);
});

router.put('/:id', async (req, res) => {
  const { id } = req.params;
  if (!(await ensureAdmin(id, req.user.id))) {
    return res.status(403).json({ error: 'Admin privileges required' });
  }

  const { name, description } = req.body;
  const project = await prisma.project.update({
    where: { id: Number(id) },
    data: { name, description },
  });
  res.json(project);
});

router.post('/:id/members', async (req, res) => {
  const { id } = req.params;
  const { email, role } = req.body;
  if (!(await ensureAdmin(id, req.user.id))) {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  if (!email || !role) {
    return res.status(400).json({ error: 'Email and role are required' });
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const membership = await prisma.projectMember.upsert({
    where: { projectId_userId: { projectId: Number(id), userId: user.id } },
    update: { role },
    create: {
      project: { connect: { id: Number(id) } },
      user: { connect: { id: user.id } },
      role,
    },
  });

  res.json(membership);
});

router.get('/:id/members', async (req, res) => {
  const { id } = req.params;
  if (!(await ensureMember(id, req.user.id))) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const members = await prisma.projectMember.findMany({
    where: { projectId: Number(id) },
    include: { user: true },
  });

  res.json(members);
});

router.post('/:id/tasks', async (req, res) => {
  const { id } = req.params;
  const { title, description, assigneeId, dueDate, status } = req.body;
  if (!(await ensureAdmin(id, req.user.id))) {
    return res.status(403).json({ error: 'Admin privileges required' });
  }
  if (!title) {
    return res.status(400).json({ error: 'Task title is required' });
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      status: status || 'TODO',
      dueDate: dueDate ? new Date(dueDate) : null,
      assignee: assigneeId ? { connect: { id: Number(assigneeId) } } : undefined,
      project: { connect: { id: Number(id) } },
    },
  });

  res.json(task);
});

router.get('/:id/tasks', async (req, res) => {
  const { id } = req.params;
  if (!(await ensureMember(id, req.user.id))) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const tasks = await prisma.task.findMany({
    where: { projectId: Number(id) },
    include: { assignee: true },
  });

  res.json(tasks);
});

router.put('/:id/tasks/:taskId', async (req, res) => {
  const { id, taskId } = req.params;
  const { title, description, assigneeId, dueDate, status } = req.body;
  const membership = await ensureMember(id, req.user.id);
  if (!membership) {
    return res.status(403).json({ error: 'Access denied' });
  }

  const task = await prisma.task.findUnique({ where: { id: Number(taskId) } });
  if (!task || task.projectId !== Number(id)) {
    return res.status(404).json({ error: 'Task not found' });
  }

  if (membership.role !== 'ADMIN' && task.assigneeId !== req.user.id) {
    return res.status(403).json({ error: 'Only admin or assignee can update this task' });
  }

  const updated = await prisma.task.update({
    where: { id: Number(taskId) },
    data: {
      title,
      description,
      status,
      dueDate: dueDate ? new Date(dueDate) : null,
      assignee: assigneeId ? { connect: { id: Number(assigneeId) } } : undefined,
    },
  });

  res.json(updated);
});

module.exports = router;
