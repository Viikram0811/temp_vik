// src/App.jsx
import React, { useState, useEffect } from 'react';
import './App.css';
import {
  Plus,
  CheckCircle,
  AlertCircle,
  Clock,
  Circle,
  ChevronDown,
  Settings,
  Search,
  Bell,
  User
} from 'lucide-react';

const API_BASE_URL = 'http://localhost:3001/api';

function App() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [newTaskTitle, setNewTaskTitle] = useState('');

  const fetchTasks = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/tasks`);
      if (!res.ok) throw new Error('Failed to fetch tasks');
      const data = await res.json();
      setTasks(data);
    } catch (err) {
      console.error("Fetch error:", err);
      showError("Could not connect to the server. Is the backend running?");
    }
  };

  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 3000);
    return () => clearInterval(interval);
  }, []);

  const showError = (message) => {
    setError(message);
    setTimeout(() => setError(null), 4000);
  };

  const showSuccess = (message) => {
    setSuccess(message);
    setTimeout(() => setSuccess(null), 3000);
  };

  // Create a new task
  const handleCreateTask = async (e) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    try {
      const res = await fetch(`${API_BASE_URL}/tasks`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTaskTitle })
      });

      if (res.ok) {
        setNewTaskTitle('');
        showSuccess("Task created successfully!");
        fetchTasks();
      } else {
        showError("Failed to create task.");
      }
    } catch (err) {
      showError("Network error occurred while creating task.");
    }
  };

  // Update task status (handles dependencies)
  const updateTaskStatus = async (taskId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE_URL}/tasks/${taskId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (!res.ok) {
        const errorData = await res.json();
        showError(errorData.error || "Failed to update status.");
        return;
      }
      
      showSuccess("Task status updated!");
      fetchTasks();
    } catch (err) {
      showError("Network error occurred while updating status.");
    }
  };

  const columns = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];
  const statusConfig = {
    'TODO': { icon: Circle, color: '#94a3b8' },
    'IN_PROGRESS': { icon: Clock, color: '#f59e0b' },
    'REVIEW': { icon: AlertCircle, color: '#8b5cf6' },
    'DONE': { icon: CheckCircle, color: '#10b981' }
  };

  const getTasksByStatus = (status) => tasks.filter(task => task.status === status);

  return (
    <div className="app">
      {/* Header */}
      <header className="header-nav">
        <div className="header-left">
          <div className="logo">
            <div className="logo-icon">TF</div>
            <span className="logo-text">TeamFlow</span>
          </div>
        </div>
        <div className="header-center">
          <div className="search-box">
            <Search size={18} />
            <input type="text" placeholder="Search tasks..." />
          </div>
        </div>
        <div className="header-right">
          <button className="icon-btn">
            <Bell size={20} />
          </button>
          <button className="icon-btn">
            <Settings size={20} />
          </button>
          <div className="avatar">
            <User size={20} />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="main-container">
        {/* Sidebar */}
        <aside className="sidebar">
          <nav className="nav-menu">
            <button className="nav-item active">
              <Circle size={18} />
              <span>Board</span>
            </button>
            <button className="nav-item">
              <Circle size={18} />
              <span>List</span>
            </button>
            <button className="nav-item">
              <Circle size={18} />
              <span>Timeline</span>
            </button>
          </nav>
        </aside>

        {/* Content Area */}
        <div className="content">
          {/* Top Bar */}
          <div className="content-header">
            <div>
              <h1>Project Board</h1>
              <p className="subtitle">Manage your team's workflow</p>
            </div>
            <button className="btn-primary">
              <Plus size={20} />
              New Task
            </button>
          </div>

          {/* Notifications */}
          {error && (
            <div className="alert alert-error">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="alert alert-success">
              <CheckCircle size={18} />
              <span>{success}</span>
            </div>
          )}

          {/* Task Creation Form */}
          <form onSubmit={handleCreateTask} className="create-task-form">
            <div className="form-input-group">
              <Plus size={18} className="form-icon" />
              <input 
                type="text" 
                className="form-input"
                placeholder="Add a new task... (press Enter to create)" 
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
              />
            </div>
            <button type="submit" className="btn-submit">Create</button>
          </form>

          {/* Kanban Board */}
          <div className="board">
            {columns.map(status => {
              const StatusIcon = statusConfig[status].icon;
              const tasksInColumn = getTasksByStatus(status);
              
              return (
                <div key={status} className="column">
                  <div className="column-header">
                    <div className="column-title">
                      <StatusIcon 
                        size={18} 
                        color={statusConfig[status].color}
                      />
                      <span>{status.replace('_', ' ')}</span>
                      <span className="task-count">{tasksInColumn.length}</span>
                    </div>
                    <button className="column-menu">
                      <ChevronDown size={16} />
                    </button>
                  </div>
                  
                  <div className="tasks-container">
                    {tasksInColumn.length === 0 ? (
                      <div className="empty-state">
                        <Circle size={32} opacity="0.2" />
                        <p>No tasks yet</p>
                      </div>
                    ) : (
                      tasksInColumn.map(task => (
                        <div 
                          key={task._id} 
                          className="task-card"
                        >
                          <div className="task-card-header">
                            <span 
                              className="task-status-dot"
                              style={{ backgroundColor: statusConfig[status].color }}
                            />
                            <span className="task-id">TASK-{task._id.slice(-4).toUpperCase()}</span>
                          </div>
                          <h4 className="task-card-title">{task.title}</h4>
                          
                          {task.dependsOn && task.dependsOn.length > 0 && (
                            <div className="task-dependencies">
                              <AlertCircle size={14} />
                              {task.dependsOn.length} dependency
                            </div>
                          )}

                          <div className="task-actions">
                            {status === 'TODO' && (
                              <button 
                                className="task-btn"
                                onClick={(e) => {
                                  e.preventDefault();
                                  updateTaskStatus(task._id, 'IN_PROGRESS');
                                }}
                              >
                                Start
                              </button>
                            )}
                            {status === 'IN_PROGRESS' && (
                              <button 
                                className="task-btn"
                                onClick={(e) => {
                                  e.preventDefault();
                                  updateTaskStatus(task._id, 'REVIEW');
                                }}
                              >
                                Review
                              </button>
                            )}
                            {status === 'REVIEW' && (
                              <button 
                                className="task-btn task-btn-success"
                                onClick={(e) => {
                                  e.preventDefault();
                                  updateTaskStatus(task._id, 'DONE');
                                }}
                              >
                                Complete
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;