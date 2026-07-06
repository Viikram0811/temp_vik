const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());



// --- DOMAIN MODEL (Mongoose Schemas) ---
const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'], default: 'TODO' },
  projectId: { type: mongoose.Schema.Types.ObjectId, ref: 'Project' },
  assigneeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  dependsOn: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }]
}, { timestamps: true });

const Task = mongoose.model('Task', TaskSchema);

// --- API ROUTES & BUSINESS RULES ---

// Get all tasks, populating dependencies
app.get('/api/tasks', async (req, res) => {
  try {
    const tasks = await Task.find().populate('dependsOn', 'title status');
    res.json(tasks);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch tasks' });
  }
});

// Create a new task
app.post('/api/tasks', async (req, res) => {
  try {
    const task = new Task(req.body);
    await task.save();
    res.status(201).json(task);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create task' });
  }
});

// Update task status with dependency conflict handling
app.patch('/api/tasks/:id/status', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;

  try {
    const task = await Task.findById(id).populate('dependsOn');
    if (!task) return res.status(404).json({ error: 'Task not found' });

    // Business Rule: Cannot complete if dependencies are not DONE
    if (status === 'DONE' && task.dependsOn && task.dependsOn.length > 0) {
      const incomplete = task.dependsOn.filter(dep => dep.status !== 'DONE');
      if (incomplete.length > 0) {
        return res.status(409).json({
          error: 'Dependency conflict: Cannot mark as DONE until all dependencies are DONE.'
        });
      }
    }

    task.status = status;
    await task.save();
    res.json(task);
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Connect to MongoDB
mongoose.connect("mongodb+srv://22311a1973_db_user:vikram123@cluster0.vtftdhg.mongodb.net/?appName=Cluster0")
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(3001, () => console.log('API running on port 3001'));
  })
  .catch(err => console.error('MongoDB connection error:', err));