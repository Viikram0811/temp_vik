# Architecture & Design Decisions Document

## Executive Summary

This document outlines the architectural decisions, design patterns, and rationale behind the TeamFlow project. It serves as a reference for developers, architects, and stakeholders to understand the system's structure and the reasoning behind key choices.

---

## 1. System Architecture Overview

### 1.1 Architectural Style

**Selected**: Layered (N-Tier) Architecture with Separation of Concerns

```
┌────────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                           │
│  React Frontend • UI Components • State Management • Styling    │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ↓
┌────────────────────────────────────────────────────────────────┐
│                    API GATEWAY LAYER                            │
│  HTTP • CORS • Request/Response Handling • Error Handling       │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ↓
┌────────────────────────────────────────────────────────────────┐
│                    BUSINESS LOGIC LAYER                         │
│  Route Handlers • Validation • Business Rules • Dependencies    │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ↓
┌────────────────────────────────────────────────────────────────┐
│                    DATA ACCESS LAYER                            │
│  Mongoose ODM • Queries • Schema Validation • Indexes           │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ↓
┌────────────────────────────────────────────────────────────────┐
│                    PERSISTENCE LAYER                            │
│  MongoDB Atlas • Collections • Documents • Transactions          │
└────────────────────────────────────────────────────────────────┘
```

**Rationale**:
- Clear separation of concerns simplifies maintenance
- Easy to test individual layers independently
- Scalable: each layer can be optimized separately
- Familiar pattern for most developers
- Suitable for medium-sized applications

### 1.2 Communication Patterns

#### Client-Server Communication
```
Frontend (React) ←→ Backend (Express) ←→ Database (MongoDB)
      ↓                    ↓                     ↓
   Fetch API          HTTP Endpoints      BSON Documents
   JSON/REST           JSON Response      Document Store
   CORS Enabled        Stateless
```

#### Data Flow Example: Creating a Task

```
1. User fills form and clicks "Create"
   ↓
2. React: Form validation (Client-side UX)
   ↓
3. Fetch API: POST /api/tasks with JSON payload
   ↓
4. Express: Receives request in route handler
   ↓
5. Middleware: JSON parsing, CORS check
   ↓
6. Route Handler: Extract request body
   ↓
7. Business Logic: Validate task data
   ↓
8. Mongoose: Create Task document with schema validation
   ↓
9. MongoDB: Insert document into tasks collection
   ↓
10. Response: Return 201 Created with task object
   ↓
11. React: setState with new task
   ↓
12. useEffect: Trigger fetchTasks() to sync
   ↓
13. UI: Board re-renders, new task appears in TODO column
```

---

## 2. Design Patterns

### 2.1 Client-Side Patterns

#### Component Pattern
```javascript
// Functional Component with Hooks
function App() {
  const [tasks, setTasks] = useState([]);
  const [error, setError] = useState(null);
  
  useEffect(() => {
    fetchTasks();
  }, []);
  
  return (<TaskBoard />);
}
```

**Pattern**: Functional Components with React Hooks
- **Rationale**: Modern React best practice, cleaner code than class components
- **State**: Local state with useState hook
- **Effects**: Side effects with useEffect hook
- **No Redux**: Sufficient complexity for hooks-based state

#### Hook Pattern: Custom Data Fetching
```javascript
// Future: Extract into custom hook
function useFetchTasks() {
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  
  const fetchTasks = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/tasks`);
      setTasks(await response.json());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);
  
  useEffect(() => {
    fetchTasks();
    const interval = setInterval(fetchTasks, 3000);
    return () => clearInterval(interval);
  }, []);
  
  return { tasks, loading, error };
}
```

### 2.2 Server-Side Patterns

#### MVC Pattern (Express)
```
Request
  ↓
Router (Route Definition)
  ↓
Controller (Route Handler / Business Logic)
  ↓
Model (Mongoose Schema / Data Access)
  ↓
Database (MongoDB)
  ↓
Response
```

**Example**: Create Task Flow
```javascript
// Routes: Define endpoints
app.post('/api/tasks', createTaskController);

// Controllers: Handle business logic
async function createTaskController(req, res) {
  const { title } = req.body;
  
  // Validation
  if (!title) {
    return res.status(400).json({ error: 'Title required' });
  }
  
  // Create model instance
  const task = new Task({ title });
  await task.save();
  
  res.status(201).json(task);
}

// Models: Define schema
const TaskSchema = new mongoose.Schema({
  title: { type: String, required: true },
  status: { type: String, enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'], default: 'TODO' },
  dependsOn: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Task' }],
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});
```

#### Middleware Pattern
```javascript
// CORS Middleware
app.use(cors());

// JSON Parser Middleware
app.use(express.json());

// Custom Error Handler Middleware
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: 'Server error' });
});
```

#### Repository Pattern (Mongoose)
```javascript
// Task Model acts as Repository
class TaskRepository {
  static async findAll() {
    return Task.find().populate('dependsOn', 'title status');
  }
  
  static async findById(id) {
    return Task.findById(id).populate('dependsOn');
  }
  
  static async create(data) {
    const task = new Task(data);
    return task.save();
  }
  
  static async updateStatus(id, status) {
    return Task.findByIdAndUpdate(id, { status }, { new: true });
  }
}
```

---

## 3. Technology Choices & Trade-offs

### 3.1 Frontend Technology Decisions

| Decision | Alternative | Why Chosen | Trade-offs |
|----------|-------------|-----------|-----------|
| React | Vue, Angular | Large ecosystem, JSX, faster learning curve | Bundle size, steep learning curve for beginners |
| Vite | Webpack, Create React App | Fast dev server, modern build tool | Smaller ecosystem than Webpack |
| CSS Variables | Tailwind, CSS-in-JS | No build dependencies, easy theming | More CSS code, less automation |
| Lucide Icons | FontAwesome, Custom SVGs | Tree-shakeable, lightweight, modern | Limited icon set |
| Fetch API | Axios, React Query | Standard browser API, no dependencies | More verbose than Axios |

### 3.2 Backend Technology Decisions

| Decision | Alternative | Why Chosen | Trade-offs |
|----------|-------------|-----------|-----------|
| Express | Fastify, Koa, Hapi | Mature, largest ecosystem, easy to learn | Slower than Fastify |
| MongoDB | PostgreSQL, MySQL | Flexible schema, great for docs, scalable | No transactions, eventual consistency |
| Mongoose | TypeORM, Raw driver | Schema validation, middleware hooks | Performance overhead |
| Node.js | Python, Java, Go | JavaScript both frontend and backend, fast | Single-threaded event loop |

---

## 4. Data Architecture

### 4.1 Data Model Evolution

#### V1.0 (Current)
```
Tasks with dependencies
- Simple task model
- No user association
- Single project
```

#### V2.0 (Planned)
```
Users
├── Owns Projects
├── Manages Tasks
└── Has Teams

Teams
├── Has Members
└── Manages Projects

Projects
├── Has Tasks
└── Owned by Teams

Tasks (Enhanced)
├── Assigned to Users
├── Belongs to Project
├── Has Dependencies
└── Has Comments
```

### 4.2 Schema Normalization Decisions

**Decision**: Minimal Normalization in MongoDB

**Rationale**:
- MongoDB embraces denormalization for performance
- Task document includes dependent task info (title, status) instead of just IDs
- Reduces number of queries needed
- Easier to cache and display data

**Trade-off**: Data duplication if dependency info changes; update consistency required

### 4.3 Indexing Strategy

```javascript
// Recommended Indexes for Performance
db.tasks.createIndex({ status: 1 });           // Fast filtering by status
db.tasks.createIndex({ projectId: 1 });        // Fast project lookup
db.tasks.createIndex({ assigneeId: 1 });       // Fast user lookup
db.tasks.createIndex({ createdAt: -1 });       // Fast time-based sorting
db.tasks.createIndex({ status: 1, createdAt: -1 }); // Compound index
```

---

## 5. API Design Principles

### 5.1 RESTful Design

#### Resource-Oriented API
```
GET    /api/tasks         → List all tasks
POST   /api/tasks         → Create new task
GET    /api/tasks/:id     → Get specific task
PATCH  /api/tasks/:id     → Update task
DELETE /api/tasks/:id     → Delete task
PATCH  /api/tasks/:id/status → Update status specifically
```

#### HTTP Status Codes
```
200 OK              → Request succeeded
201 Created         → Resource created
204 No Content      → Request succeeded, no body
400 Bad Request     → Invalid input
401 Unauthorized    → Authentication required
403 Forbidden       → Access denied
404 Not Found       → Resource not found
409 Conflict        → Business rule violation
500 Server Error    → Internal error
503 Unavailable     → Service temporarily unavailable
```

#### Request/Response Format
```javascript
// Request
{
  "title": "Design database",
  "status": "TODO"
}

// Success Response
{
  "_id": "507f1f77bcf86cd799439011",
  "title": "Design database",
  "status": "TODO",
  "dependsOn": [],
  "createdAt": "2026-07-07T12:00:00Z",
  "updatedAt": "2026-07-07T12:00:00Z"
}

// Error Response
{
  "error": "Dependency conflict",
  "message": "Cannot mark as DONE until all dependencies are DONE",
  "statusCode": 409
}
```

### 5.2 API Versioning

**Decision**: No versioning in V1.0 (`/api/v1` deferred)

**Rationale**:
- Small API surface area (3 endpoints)
- Backward compatible changes only
- Easier deployment

**When to implement**: If API fundamentally changes or needs breaking changes

---

## 6. Security Considerations

### 6.1 Current Security Gaps (Known Issues)

1. **No Authentication**
   - All endpoints publicly accessible
   - No user identity verification
   - **Mitigation**: Trusted network only

2. **No Input Validation**
   - No schema validation on create
   - **Mitigation**: Mongoose default validation

3. **No Rate Limiting**
   - Vulnerable to DDoS attacks
   - **Mitigation**: Add express-rate-limit in production

4. **No HTTPS**
   - Credentials sent in plaintext
   - **Mitigation**: Enable HTTPS in production

### 6.2 Security Roadmap

#### Phase 1: Authentication (High Priority)
```javascript
// JWT-based authentication
app.post('/api/auth/login', async (req, res) => {
  const user = await User.findOne({ email: req.body.email });
  const token = jwt.sign({ userId: user._id }, SECRET_KEY);
  res.json({ token });
});

// Middleware: Verify token
const auth = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    req.userId = jwt.verify(token, SECRET_KEY).userId;
    next();
  } catch (err) {
    res.status(401).json({ error: 'Invalid token' });
  }
};

app.get('/api/tasks', auth, getTasksController);
```

#### Phase 2: Authorization & RBAC
- Role-based access control
- Permission model (Creator, Assignee, Team Member, Viewer)

#### Phase 3: Data Protection
- Encryption at rest (MongoDB native encryption)
- Encryption in transit (TLS 1.3)
- Field-level encryption for sensitive data

---

## 7. Performance Considerations

### 7.1 Current Performance Characteristics

#### Frontend Performance
```
Page Load: ~2-3 seconds (with Vite)
Task Creation: ~200-500ms
Task Status Update: ~200-300ms
Poll Interval: 3 seconds (to balance freshness vs load)
```

#### Backend Performance
```
Get All Tasks: O(n) where n = total tasks
Create Task: O(1) + validation
Update Status: O(1) + dependency check
MongoDB Query: Indexed lookups
```

### 7.2 Performance Optimization Roadmap

| Issue | Impact | Solution | Priority |
|-------|--------|----------|----------|
| No pagination | Scalability | Implement cursor pagination | High |
| 3s polling | Real-time latency | WebSocket/SSE | Medium |
| No caching | Repeated queries | Redis cache layer | Medium |
| No query optimization | DB load | Query analysis & indexing | High |
| Large bundle size | Load time | Code splitting, lazy loading | Low |

### 7.3 Scaling Strategy

#### Horizontal Scaling
```
Load Balancer
    ├── Server 1 (Express)
    ├── Server 2 (Express)
    └── Server 3 (Express)
         └─→ MongoDB Atlas (Shared)
```

#### Database Optimization
- Sharding by projectId for large datasets
- Read replicas for increased query capacity
- Aggregation pipeline for analytics

---

## 8. Error Handling & Logging

### 8.1 Error Handling Strategy

#### Categorized Errors
```javascript
// Validation Error
{
  type: 'VALIDATION_ERROR',
  statusCode: 400,
  message: 'Invalid input',
  details: { field: 'title', error: 'Required' }
}

// Business Logic Error
{
  type: 'BUSINESS_LOGIC_ERROR',
  statusCode: 409,
  message: 'Cannot mark as DONE',
  details: { reason: 'Incomplete dependencies' }
}

// Database Error
{
  type: 'DATABASE_ERROR',
  statusCode: 500,
  message: 'Failed to fetch tasks',
  details: { query: 'find()', error: 'Connection timeout' }
}

// Server Error
{
  type: 'SERVER_ERROR',
  statusCode: 500,
  message: 'Internal server error',
  details: { requestId: 'req-123' }
}
```

#### Frontend Error Handling
```javascript
try {
  const res = await fetch(url);
  const data = await res.json();
  
  if (!res.ok) {
    // Handle error
    showError(data.error || 'Operation failed');
  }
} catch (err) {
  // Network error
  showError('Network error: ' + err.message);
}
```

### 8.2 Logging Strategy (Future)

```javascript
// Structured logging
logger.info('Task created', {
  taskId: task._id,
  userId: req.userId,
  timestamp: new Date(),
  duration: 150 // ms
});

logger.error('Database error', {
  operation: 'create',
  error: err.message,
  stack: err.stack
});
```

---

## 9. Testing Strategy

### 9.1 Testing Pyramid

```
        ╱╲
       ╱  ╲     E2E Tests (5-10%)
      ╱────╲    - Full user workflows
     ╱      ╲   - Browser testing with Cypress
    ╱────────╲
   ╱          ╲  Integration Tests (20-30%)
  ╱            ╲ - API endpoint testing
 ╱──────────────╲ - Database integration
╱                ╲ - Service interactions
╱──────────────────╲
                    Unit Tests (60-70%)
                    - Component testing
                    - Function testing
                    - Business logic
```

### 9.2 Testing Examples

#### Unit Test (Jest)
```javascript
// __tests__/utils/validators.test.js
describe('Task Validator', () => {
  test('should validate valid task', () => {
    const task = { title: 'Test', status: 'TODO' };
    expect(validateTask(task)).toBe(true);
  });
  
  test('should reject empty title', () => {
    const task = { title: '', status: 'TODO' };
    expect(validateTask(task)).toBe(false);
  });
});
```

#### Integration Test (Supertest)
```javascript
// __tests__/api/tasks.integration.test.js
describe('POST /api/tasks', () => {
  test('should create task', async () => {
    const res = await request(app)
      .post('/api/tasks')
      .send({ title: 'New task' });
    
    expect(res.status).toBe(201);
    expect(res.body.title).toBe('New task');
  });
});
```

#### E2E Test (Cypress)
```javascript
// cypress/e2e/kanban.cy.js
describe('Kanban Board', () => {
  it('should create and move task', () => {
    cy.visit('http://localhost:5174');
    cy.get('[data-testid=create-task-input]').type('New task');
    cy.get('[data-testid=create-button]').click();
    
    cy.get('[data-testid=task-card]').contains('New task').should('be.visible');
    cy.get('[data-testid=start-button]').click();
    
    cy.get('[data-testid=in-progress-column]').contains('New task').should('be.visible');
  });
});
```

---

## 10. Deployment Architecture

### 10.1 Development Environment
```
Developer Machine
├── Frontend: Vite Dev Server (Port 5174)
├── Backend: Node.js Dev Server (Port 3001)
└── Database: MongoDB Atlas (Cloud)
```

### 10.2 Production Environment (Planned)

```
CDN (CloudFlare)
  ├─→ S3 (Static Frontend Assets)
  ├─→ Load Balancer (AWS ELB)
  │    └─→ EC2 Instances (Express Servers)
  │         └─→ MongoDB Atlas (Production Cluster)
  └─→ Route 53 (DNS)

Monitoring:
  ├── CloudWatch (Logs)
  ├── New Relic (APM)
  └── DataDog (Infrastructure)
```

### 10.3 CI/CD Pipeline (Planned)

```yaml
# .github/workflows/deploy.yml
on: [push]
jobs:
  test:
    - Run linter
    - Run unit tests
    - Run integration tests
  
  build:
    - Build frontend bundle
    - Build backend image
  
  deploy:
    - Deploy to staging
    - Run E2E tests
    - Deploy to production
```

---

## 11. Development Workflow

### 11.1 Local Development Setup

```bash
# Clone and setup
git clone <repo>
cd teamflow

# Backend
cd teamflow-backend
npm install
cp .env.example .env
npm run dev

# Frontend (in another terminal)
cd teamflow_frontend
npm install
npm run dev

# App ready at http://localhost:5174
```

### 11.2 Recommended Development Tools

```
Frontend:
  - VS Code with ESLint extension
  - React DevTools browser extension
  - Prettier for code formatting

Backend:
  - VS Code with Thunder Client/REST Client
  - Compass (MongoDB GUI)
  - Postman for API testing

General:
  - Git
  - Docker (optional)
  - Terminal (zsh/bash)
```

---

## 12. Code Organization Best Practices

### 12.1 Folder Structure Principles

```
teamflow/
├── Backend
│   ├── routes/          # API endpoints
│   ├── controllers/     # Business logic
│   ├── models/          # Data schemas
│   ├── middleware/      # Custom middleware
│   ├── services/        # Business services
│   ├── utils/           # Utility functions
│   ├── tests/           # Unit & integration tests
│   └── config/          # Configuration files
│
└── Frontend
    ├── src/
    │   ├── components/  # React components
    │   ├── hooks/       # Custom hooks
    │   ├── services/    # API services
    │   ├── utils/       # Utility functions
    │   ├── styles/      # Global styles
    │   └── tests/       # Component tests
    └── public/          # Static assets
```

### 12.2 Naming Conventions

```javascript
// Files
TaskController.js       // Controllers (PascalCase)
taskService.js          // Services (camelCase)
taskValidator.js        // Utilities (camelCase)
task.test.js            # Tests (*.test.js)

// Functions
function createTask()   // camelCase
function validateEmail()
async function fetchTasks()

// Constants
const API_BASE_URL = '...';
const MAX_TITLE_LENGTH = 500;

// Classes
class TaskRepository {}
class ValidationError extends Error {}
```

---

## 13. Documentation Standards

### 13.1 Code Comments

```javascript
/**
 * Updates task status with dependency validation
 * 
 * @param {string} taskId - The MongoDB ObjectId of the task
 * @param {string} newStatus - One of: TODO, IN_PROGRESS, REVIEW, DONE
 * 
 * @returns {Promise<Object>} Updated task object
 * 
 * @throws {ValidationError} If newStatus is invalid
 * @throws {ConflictError} If dependencies are not DONE
 * 
 * Business Rule: Cannot mark as DONE if dependencies not DONE
 * 
 * @example
 * const task = await updateTaskStatus('507f1f77bcf86cd799439011', 'DONE');
 */
async function updateTaskStatus(taskId, newStatus) {
  // Implementation
}
```

### 13.2 README Structure

```markdown
# Project Name

Brief description

## Table of Contents
## Installation
## Usage
## API Documentation
## Architecture
## Contributing
## License
```

---

## 14. Decision Log

| Date | Decision | Rationale | Impact | Status |
|------|----------|-----------|--------|--------|
| 2026-07-01 | Use MongoDB | Flexible schema, scalable | Easy to modify | ✅ Implemented |
| 2026-07-02 | Kanban 4-column | Aligns with Agile | User-friendly | ✅ Implemented |
| 2026-07-03 | 3s polling | Simple vs WebSocket | UX acceptable | ✅ Implemented |
| 2026-07-04 | No auth V1 | Reduce complexity | Security risk | ⏳ To address |
| 2026-07-05 | React Hooks only | No Redux needed yet | Simpler codebase | ✅ Implemented |
| 2026-07-06 | Plain CSS | No build overhead | More control | ✅ Implemented |

---

## Conclusion

This architecture provides a solid foundation for TeamFlow v1.0 with room for growth and optimization. The chosen patterns and technologies balance simplicity, performance, and maintainability. As the application scales, the documented roadmap provides clear guidance for enhancements and architectural evolution.

---

**Document Version**: 1.0  
**Last Updated**: July 7, 2026  
**Maintained By**: Development Team
