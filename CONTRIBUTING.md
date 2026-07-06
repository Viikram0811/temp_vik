# Contributing to TeamFlow

Thank you for your interest in contributing to TeamFlow! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Workflow](#development-workflow)
- [Coding Standards](#coding-standards)
- [Commit Guidelines](#commit-guidelines)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)

---

## Code of Conduct

### Our Pledge

We are committed to providing a welcoming and inspiring community for all. Please read and abide by our Code of Conduct:

- Be respectful and inclusive
- Welcome people of all backgrounds and experience levels
- Focus on constructive criticism
- Report violations to maintainers

---

## Getting Started

### Prerequisites

- Node.js ≥ 16.x
- npm ≥ 7.x or yarn
- Git
- MongoDB Atlas account
- Basic knowledge of React and Express.js

### Local Setup

1. **Fork the Repository**
```bash
# Click "Fork" on GitHub
git clone https://github.com/YOUR_USERNAME/teamflow.git
cd teamflow
```

2. **Add Upstream Remote**
```bash
git remote add upstream https://github.com/ORIGINAL_OWNER/teamflow.git
git fetch upstream
```

3. **Install Dependencies**
```bash
# Backend
cd teamflow-backend
npm install
cp .env.example .env
# Edit .env with your MongoDB connection string

# Frontend (in separate terminal)
cd ../teamflow_frontend
npm install
```

4. **Verify Setup**
```bash
# Terminal 1: Backend
cd teamflow-backend
npm run dev
# Should see: "API running on port 3001"

# Terminal 2: Frontend
cd teamflow_frontend
npm run dev
# Should see: "Local: http://localhost:5174"
```

---

## Development Workflow

### Creating a Feature Branch

```bash
# Update main branch
git fetch upstream
git checkout main
git reset --hard upstream/main

# Create feature branch
git checkout -b feature/your-feature-name
# or
git checkout -b bugfix/your-bug-fix
# or
git checkout -b docs/update-readme
```

### Branch Naming Convention

```
feature/   - New features (feature/user-auth, feature/drag-drop)
bugfix/    - Bug fixes (bugfix/login-error, bugfix/task-delete)
docs/      - Documentation (docs/update-readme)
refactor/  - Code refactoring (refactor/api-routes)
test/      - Tests (test/task-controller)
perf/      - Performance (perf/optimize-queries)
```

### Making Changes

1. **Create focused commits**
```bash
git add src/components/TaskCard.jsx
git commit -m "feat: add task card hover effects"
```

2. **Keep commits atomic**
- One logical change per commit
- Avoid mixing multiple features in one commit

3. **Sync with upstream regularly**
```bash
git fetch upstream
git rebase upstream/main
# Resolve any conflicts
```

---

## Coding Standards

### JavaScript/React Code Style

#### File Organization

```javascript
// 1. Import statements (external first, then local)
import React, { useState, useEffect } from 'react';
import { Plus, Trash } from 'lucide-react';
import './TaskCard.css';
import { fetchTasks } from './api';

// 2. Constants
const MAX_TITLE_LENGTH = 500;
const API_BASE_URL = 'http://localhost:3001/api';

// 3. Component definition
function TaskCard({ taskId, onDelete }) {
  // Hooks
  const [task, setTask] = useState(null);
  
  // Effects
  useEffect(() => {
    // Load task
  }, [taskId]);
  
  // Helper functions
  const handleDelete = () => {
    onDelete(taskId);
  };
  
  // Render
  return <div className="task-card">{/* JSX */}</div>;
}

// 4. Exports
export default TaskCard;
export { TaskCard };
```

#### Naming Conventions

```javascript
// Components (PascalCase)
function TaskCard() {}
function TaskBoard() {}

// Functions (camelCase)
function fetchTasks() {}
function validateEmail() {}
async function updateTaskStatus(id, status) {}

// Constants (UPPER_SNAKE_CASE)
const MAX_RETRIES = 3;
const API_TIMEOUT = 5000;
const DEFAULT_STATUS = 'TODO';

// React hooks (use* prefix)
function useFetchTasks() {}
function useTaskState() {}

// Event handlers (handle* prefix)
function handleSubmit(e) {}
function handleDelete() {}

// Getters (get* prefix)
function getTasksByStatus(status) {}
function getAvailableDependencies() {}

// Predicates (is*/** prefix)
function isTaskValid(task) {}
function hasCircularDependency(taskId) {}
```

#### Code Quality

```javascript
// ✅ Good: Clear and readable
function updateTaskStatus(taskId, newStatus) {
  const isValidStatus = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'].includes(newStatus);
  if (!isValidStatus) {
    throw new Error(`Invalid status: ${newStatus}`);
  }
  return fetch(`/api/tasks/${taskId}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: newStatus })
  });
}

// ❌ Bad: Unclear and hard to maintain
function updateStatus(id, s) {
  const statuses = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];
  if (!statuses.includes(s)) throw 'Invalid';
  return fetch(`/api/tasks/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status: s })
  });
}
```

### CSS Standards

```css
/* Use CSS Variables for theming */
:root {
  --primary: #0052cc;
  --danger: #ca3521;
  --spacing-sm: 8px;
  --spacing-md: 16px;
  --shadow-sm: 0 1px 3px rgba(0, 0, 0, 0.1);
}

/* BEM Naming */
.task-card {
  padding: var(--spacing-md);
  background: white;
}

.task-card__header {
  display: flex;
  justify-content: space-between;
}

.task-card__title {
  font-weight: 600;
  color: var(--text-dark);
}

.task-card--completed {
  opacity: 0.6;
  text-decoration: line-through;
}

.task-card__button--primary {
  background: var(--primary);
  color: white;
}

.task-card__button--danger {
  background: var(--danger);
  color: white;
}
```

### Backend Code Style (Express/Node)

```javascript
// routes/tasks.js
const express = require('express');
const router = express.Router();
const TaskController = require('../controllers/TaskController');
const { validateTask } = require('../middleware/validators');

// GET /api/tasks
router.get('/', TaskController.getAll);

// POST /api/tasks
router.post('/', validateTask, TaskController.create);

// PATCH /api/tasks/:id/status
router.patch('/:id/status', TaskController.updateStatus);

module.exports = router;
```

```javascript
// controllers/TaskController.js
class TaskController {
  static async getAll(req, res) {
    try {
      const tasks = await Task.find().populate('dependsOn', 'title status');
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: 'Failed to fetch tasks' });
    }
  }
  
  static async create(req, res) {
    try {
      const task = new Task(req.body);
      await task.save();
      res.status(201).json(task);
    } catch (error) {
      res.status(400).json({ error: error.message });
    }
  }
  
  static async updateStatus(req, res) {
    // Implementation
  }
}

module.exports = TaskController;
```

---

## Commit Guidelines

### Commit Message Format

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Types

- **feat**: New feature
- **fix**: Bug fix
- **docs**: Documentation changes
- **style**: Code style changes (formatting, etc.)
- **refactor**: Code refactoring
- **perf**: Performance improvement
- **test**: Adding/updating tests
- **chore**: Build, dependencies, or tooling

### Examples

```bash
# Feature
git commit -m "feat(task): add task status workflow validation"

# Bug fix
git commit -m "fix(api): prevent circular dependencies in tasks"

# Documentation
git commit -m "docs(readme): add setup instructions"

# Refactor
git commit -m "refactor(api): extract validation to middleware"
```

### Commit Message Guidelines

1. **Use imperative mood** ("add" not "added" or "adds")
2. **First line ≤ 50 characters**
3. **Detailed body (if needed) ≤ 72 characters per line**
4. **Reference issues**: "Fixes #123" or "Closes #456"

Example:

```
feat(task): add dependency validation to prevent circular references

- Validate no circular dependencies when creating/updating tasks
- Add pre-save hook to Task schema
- Return 409 Conflict if circular dependency detected
- Add unit tests for circular dependency detection

Fixes #123
```

---

## Pull Request Process

### Before Creating PR

1. **Update branch with latest changes**
```bash
git fetch upstream
git rebase upstream/main
git push -f origin your-feature-branch
```

2. **Run linter**
```bash
# Frontend
cd teamflow_frontend && npm run lint

# Backend (if linter is configured)
cd teamflow-backend && npm run lint
```

3. **Test your changes**
```bash
# Manual testing
npm run dev

# Or automated (if available)
npm run test
```

4. **Update documentation if needed**

### Creating PR

1. **Push to your fork**
```bash
git push -u origin feature/your-feature-name
```

2. **Create PR on GitHub**
   - Go to https://github.com/YOUR_USERNAME/teamflow/pulls
   - Click "New Pull Request"
   - Select your branch
   - Fill in the PR template

### PR Title Format

```
[Type] Brief description (50 characters max)

Examples:
- [Feature] Add task drag-and-drop interface
- [Fix] Resolve circular dependency validation bug
- [Docs] Update API documentation
- [Refactor] Extract validation to middleware
```

### PR Description Template

```markdown
## Description
Brief description of changes

## Type of Change
- [ ] New feature
- [ ] Bug fix
- [ ] Documentation update
- [ ] Code refactoring
- [ ] Performance improvement

## Changes Made
- Change 1
- Change 2
- Change 3

## Testing
- [ ] Unit tests added/updated
- [ ] Manual testing performed
- [ ] Tested on (browser/OS)

## Screenshots/Video (if UI changes)
[Attach screenshot or video]

## Checklist
- [ ] Code follows style guidelines
- [ ] Comments added for complex logic
- [ ] Documentation updated
- [ ] No new warnings generated
- [ ] Tests pass locally
- [ ] Changes don't break existing functionality

## Related Issues
Closes #123
Related to #456
```

---

## Testing

### Frontend Testing (Future)

```bash
# Run Jest tests
npm run test

# Run with coverage
npm run test -- --coverage

# Run in watch mode
npm run test -- --watch

# Run E2E tests with Cypress
npm run test:e2e
```

### Backend Testing (Future)

```bash
# Run tests
npm run test

# Run with coverage
npm run test -- --coverage

# Run specific test file
npm run test -- __tests__/api/tasks.test.js
```

### Manual Testing Checklist

- [ ] Can create a task
- [ ] Can update task status
- [ ] Dependency validation works
- [ ] Circular dependency prevented
- [ ] Real-time sync working (3 seconds)
- [ ] Error messages display correctly
- [ ] No console errors
- [ ] Responsive on different screen sizes

---

## Documentation

### Code Comments

Add comments for:
- Complex logic
- Non-obvious implementations
- Business rules

```javascript
/**
 * Validates task status transition with dependency checking
 * 
 * @param {string} taskId - MongoDB ObjectId
 * @param {string} newStatus - Target status
 * 
 * @returns {Promise<Object>} Updated task
 * 
 * @throws {Error} If status invalid or dependencies incomplete
 * 
 * Business Rule: Cannot mark DONE if dependencies not DONE
 */
async function updateTaskStatus(taskId, newStatus) {
  // Implementation
}
```

### Updating README

If your changes affect setup or usage:
1. Update the relevant section in README.md
2. Add yourself to contributors list (optional)
3. Update version number if major changes

### Updating ARCHITECTURE.md

If you make architectural decisions:
1. Document the decision
2. Add rationale
3. Note any trade-offs

---

## Review Process

### What Reviewers Look For

- ✅ Code quality and consistency
- ✅ Tests included and passing
- ✅ Documentation updated
- ✅ No breaking changes
- ✅ Performance implications
- ✅ Security considerations

### Responding to Review Comments

```bash
# Make requested changes
git add .
git commit -m "fix: address review comments"
git push origin feature/your-feature-name

# Re-request review after changes
# (GitHub allows re-requesting reviews)
```

---

## Helpful Resources

- [React Documentation](https://react.dev)
- [Express.js Guide](https://expressjs.com)
- [MongoDB Documentation](https://docs.mongodb.com)
- [Git Book](https://git-scm.com/book)
- [Commit Guidelines](https://www.conventionalcommits.org)

---

## Questions?

- Check existing issues for answers
- Ask in discussions
- Read documentation first

---

Thank you for contributing to TeamFlow! 🎉
