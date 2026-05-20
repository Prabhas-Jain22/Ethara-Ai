const express = require('express');
const prisma = require('../prisma');
const authMiddleware = require('../middleware/auth');
const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  const projects = await prisma.project.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: {
      tasks: { include: { assignee: true } },
      members: { include: { user: true } },
    },
  });

  const allTasks = projects.flatMap((project) => project.tasks);
  const overdueTasks = allTasks.filter((task) => {
    return task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'DONE';
  });

  const summary = {
    projectCount: projects.length,
    totalTasks: allTasks.length,
    todo: allTasks.filter((task) => task.status === 'TODO').length,
    inProgress: allTasks.filter((task) => task.status === 'IN_PROGRESS').length,
    done: allTasks.filter((task) => task.status === 'DONE').length,
    overdue: overdueTasks.length,
    projects,
    overdueTasks,
  };

  res.json(summary);
});

module.exports = router;
