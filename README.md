# TeamFlow - Professional Project Management Platform

![TeamFlow](https://img.shields.io/badge/status-active-brightgreen) ![Version](https://img.shields.io/badge/version-1.0.0-blue) ![License](https://img.shields.io/badge/license-ISC-green)

> A modern, full-stack Kanban board application for managing team workflows with real-time task tracking, dependency management, and professional UI inspired by Jira.

## 📋 Table of Contents

- [Project Overview](#project-overview)
- [Architecture](#architecture)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Design Decisions](#design-decisions)
- [Assumptions](#assumptions)
- [Known Limitations](#known-limitations)
- [Future Enhancements](#future-enhancements)

---

## 🎯 Project Overview

**TeamFlow** is a full-stack web application designed to streamline team project management through an intuitive Kanban board interface. It combines a robust Node.js/Express backend with MongoDB persistence and a modern React frontend featuring a professional, Jira-like UI.

### Key Use Cases

- **Agile Team Management**: Organize tasks across multiple workflow stages (TODO → IN_PROGRESS → REVIEW → DONE)
- **Dependency Tracking**: Manage task dependencies to prevent work on incomplete prerequisites
- **Real-time Updates**: Automatic sync between frontend and backend every 3 seconds
- **Professional Workflows**: Enforce business rules like preventing task completion until dependencies are resolved

---

## 🏗️ Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                      CLIENT LAYER (Browser)                      │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  React 19.2.7 Frontend                                   │   │
│  │  ├─ Vite Development Server (Port 5174)                  │   │
│  │  ├─ Lucide React Icons                                   │   │
│  │  ├─ Custom CSS (Professional Design System)              │   │
│  │  └─ State Management (React Hooks)                       │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                            │ HTTP/CORS
                            │ REST API
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                    API LAYER (Node.js/Express)                   │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  Express Server (Port 3001)                              │   │
│  │  ├─ CORS Middleware                                      │   │
│  │  ├─ JSON Parser                                          │   │
│  │  ├─ Route Handlers                                       │   │
│  │  └─ Business Logic Layer                                 │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
                            │ MongoDB Driver
                            │ Mongoose ORM
                            ↓
┌─────────────────────────────────────────────────────────────────┐
│                 DATA LAYER (MongoDB Atlas)                        │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  MongoDB Database: timesplit                             │   │
│  │  ├─ Collections                                          │   │
│  │  │  ├─ tasks (Document Store)                            │   │
│  │  │  ├─ users (User Profiles)                             │   │
│  │  │  └─ projects (Project Metadata)                       │   │
│  │  └─ Indexes (Performance Optimization)                   │   │
│  └──────────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────────┘
```

### Data Flow Diagram

```
User Action (Frontend)
    ↓
Form Submission / Button Click
    ↓
API Request (Fetch API)
    ↓
Express Route Handler
    ↓
Business Logic / Validation
    ↓
Mongoose Model Operation
    ↓
MongoDB Query Execution
    ↓
Response Generation
    ↓
HTTP Response → Frontend
    ↓
React State Update
    ↓
UI Re-render
    ↓
User Sees Updated Data
```

---

## 📊 Entity Relationship Diagram (ERD)

### Domain Model

```
┌─────────────────────────────────────────────────────────────────┐
│                    LOGICAL DOMAIN MODEL                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌──────────────────┐      ┌──────────────────┐                 │
│  │     PROJECT      │      │      USER        │                 │
│  ├──────────────────┤      ├──────────────────┤                 │
│  │ id (UUID)        │      │ id (UUID)        │                 │
│  │ name             │      │ name             │                 │
│  │ description      │      │ email            │                 │
│  │ createdAt        │      │ role             │                 │
│  │ updatedAt        │      │ createdAt        │                 │
│  └────────┬─────────┘      │ updatedAt        │                 │
│           │                └──────────────────┘                 │
│           │ 1:N                                                 │
│           │                                                     │
│           ↓                                                     │
│  ┌──────────────────────────────────────┐                      │
│  │          TASK                        │                      │
│  ├──────────────────────────────────────┤                      │
│  │ id (ObjectId)                        │                      │
│  │ title (String, Required)             │                      │
│  │ status (Enum)                        │                      │
│  │   - TODO                             │                      │
│  │   - IN_PROGRESS                      │                      │
│  │   - REVIEW                           │                      │
│  │   - DONE                             │                      │
│  │ projectId (FK → Project)             │                      │
│  │ assigneeId (FK → User)               │                      │
│  │ dependsOn (Array of Task IDs)        │ ← Self-Referential   │
│  │ createdAt (Timestamp)                │   N:N Relationship   │
│  │ updatedAt (Timestamp)                │                      │
│  └──────────────────────────────────────┘                      │
│                                                                   │
│  CONSTRAINTS:                                                    │
│  • Task.status must be one of: TODO, IN_PROGRESS, REVIEW, DONE  │
│  • Task.dependsOn cannot create circular dependencies           │
│  • Cannot mark Task as DONE if dependencies are not DONE        │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### MongoDB Collections Schema

#### Tasks Collection
```javascript
{
  _id: ObjectId,
  title: String,  // Required
  status: String, // Enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'], Default: 'TODO'
  projectId: ObjectId, // References: Projects._id
  assigneeId: ObjectId, // References: Users._id (Optional)
  dependsOn: [ObjectId], // Array of Task._id (Self-referential)
  createdAt: Date, // Automatic
  updatedAt: Date  // Automatic
}
```

#### Users Collection (Future Use)
```javascript
{
  _id: ObjectId,
  name: String,
  email: String,
  role: String, // admin, team_member, viewer
  createdAt: Date,
  updatedAt: Date
}
```

#### Projects Collection (Future Use)
```javascript
{
  _id: ObjectId,
  name: String,
  description: String,
  createdAt: Date,
  updatedAt: Date
}
```

---

## ✨ Features

### ✅ Implemented Features

#### Core Features
- **Kanban Board**: 4-column workflow (TODO → IN_PROGRESS → REVIEW → DONE)
- **Task Management**: Create, view, and update tasks in real-time
- **Task Status Workflow**: Move tasks through workflow stages with validation
- **Dependency Management**: Define task dependencies with business rule enforcement
- **Real-time Sync**: Automatic data refresh every 3 seconds
- **Error Handling**: User-friendly error and success notifications

#### UI/UX Features
- **Professional Design**: Jira-inspired interface with modern aesthetics
- **Responsive Layout**: Header, sidebar, and main content area
- **Visual Feedback**: Color-coded status indicators, hover effects, animations
- **Icon System**: Lucide React icons for visual clarity
- **Empty States**: Helpful messages when columns have no tasks
- **Task Cards**: Rich card design with status dot, ID, title, dependencies, and action buttons

#### Backend Features
- **RESTful API**: Well-structured endpoints with proper HTTP methods
- **CORS Support**: Cross-origin requests enabled for frontend communication
- **Mongoose ODM**: Database abstraction with schema validation
- **Dependency Conflict Handling**: Prevents invalid state transitions
- **Timestamps**: Automatic creation and update tracking

### 🔮 Planned Features (Future Enhancements)

- User authentication and authorization
- Multi-project support with project creation/deletion
- Task assignment to team members
- Comments and activity log on tasks
- File attachments and media support
- Advanced filtering and search
- Drag-and-drop interface for task movement
- Notifications and reminders
- Custom workflows per project
- Analytics and reporting dashboard
- Integration with Slack/Teams
- Mobile app support

---

## 🛠️ Tech Stack

### Backend
| Component | Technology | Version |
|-----------|-----------|---------|
| Runtime | Node.js | Latest LTS |
| Framework | Express.js | 5.2.1 |
| Database | MongoDB (Atlas) | Latest |
| ODM | Mongoose | 9.7.3 |
| CORS | cors | 2.8.6 |
| Environment | dotenv | 17.4.2 |

### Frontend
| Component | Technology | Version |
|-----------|-----------|---------|
| Library | React | 19.2.7 |
| DOM | React DOM | 19.2.7 |
| Build Tool | Vite | 8.1.1 |
| Icons | Lucide React | 1.23.0 |
| Linter | ESLint | 10.6.0 |

### Infrastructure
- **Database**: MongoDB Atlas (Cloud)
- **Hosting**: Local/Development (Ready for deployment)
- **Version Control**: Git

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** ≥ 16.x
- **npm** ≥ 7.x or **yarn**
- **MongoDB Atlas** account (or local MongoDB instance)
- **Git** for version control

### Installation

#### 1. Clone Repository
```bash
git clone <repository-url>
cd teamflow
```

#### 2. Setup Backend

```bash
cd teamflow-backend

# Install dependencies
npm install

# Create .env file
cat > .env << EOF
MONGODB_URI=mongodb+srv://22311a1973_db_user:vikram123@cluster0.vtftdhg.mongodb.net/?appName=Cluster0
PORT=3001
NODE_ENV=development
EOF

# Start development server
npm run dev
```

Backend will be available at `http://localhost:3001`

#### 3. Setup Frontend

```bash
cd ../teamflow_frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

Frontend will be available at `http://localhost:5174`

### Verification Checklist

- [ ] Backend server running on port 3001
- [ ] Frontend server running on port 5174
- [ ] MongoDB connection established
- [ ] No CORS errors in browser console
- [ ] Can create a new task
- [ ] Can move task between columns
- [ ] Real-time updates working (3-second sync)

---

## 🔐 Environment Variables

### Backend (.env)

```env
# Database Configuration
MONGODB_URI=mongodb+srv://USERNAME:PASSWORD@CLUSTER_NAME.mongodb.net/DATABASE_NAME?appName=Cluster0

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS Configuration (Optional)
CORS_ORIGIN=http://localhost:5174
```

### Frontend

No environment variables required. API base URL is hardcoded:
```javascript
const API_BASE_URL = 'http://localhost:3001/api';
```

**For Production**, create a `.env` file:
```env
VITE_API_BASE_URL=https://api.teamflow.com
```

---

## 📁 Project Structure

```
teamflow/
├── README.md                          # Main documentation
├── ARCHITECTURE.md                    # Architecture decisions
├── DATABASE_SCHEMA.md                 # Database schema details
│
├── teamflow-backend/
│   ├── package.json
│   ├── .env                           # Environment variables (not in git)
│   ├── server.js                      # Main Express server
│   ├── db/
│   │   ├── models/                    # Mongoose schemas
│   │   │   └── Task.js
│   │   └── config.js                  # Database connection
│   ├── routes/
│   │   └── tasks.js                   # Task endpoints
│   ├── middleware/
│   │   └── errorHandler.js            # Error handling middleware
│   └── utils/
│       └── validators.js              # Input validation
│
├── teamflow_frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx                   # Entry point
│   │   ├── App.jsx                    # Main app component
│   │   ├── App.css                    # Global styles
│   │   ├── components/                # Reusable components (Future)
│   │   ├── hooks/                     # Custom hooks (Future)
│   │   ├── services/                  # API services (Future)
│   │   └── assets/                    # Static assets
│   └── public/                        # Public files
│
└── .gitignore
```

---

## 📊 Database Schema

### Task Collection (Detailed)

```javascript
// MongoDB Collection: tasks
db.tasks.createCollection("tasks");

// Indexes for Performance
db.tasks.createIndex({ status: 1 });
db.tasks.createIndex({ projectId: 1 });
db.tasks.createIndex({ assigneeId: 1 });
db.tasks.createIndex({ createdAt: -1 });

// Sample Document
{
  "_id": ObjectId("507f1f77bcf86cd799439011"),
  "title": "Design database schema",
  "status": "IN_PROGRESS",
  "projectId": ObjectId("507f1f77bcf86cd799439010"),
  "assigneeId": ObjectId("507f1f77bcf86cd799439009"),
  "dependsOn": [
    ObjectId("507f1f77bcf86cd799439008"),
    ObjectId("507f1f77bcf86cd799439007")
  ],
  "createdAt": ISODate("2026-07-07T12:00:00Z"),
  "updatedAt": ISODate("2026-07-07T12:30:00Z")
}
```

### Validation Rules

```javascript
// Mongoose Schema Validation
const TaskSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Task title is required'],
    minlength: [1, 'Title cannot be empty'],
    maxlength: [500, 'Title cannot exceed 500 characters'],
    trim: true
  },
  status: {
    type: String,
    enum: {
      values: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'],
      message: '{VALUE} is not a valid status'
    },
    default: 'TODO'
  },
  projectId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Project',
    sparse: true
  },
  assigneeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    sparse: true
  },
  dependsOn: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Task'
  }],
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Pre-save hook for validation
TaskSchema.pre('save', async function(next) {
  // Validate no circular dependencies
  // Validate dependencies exist
  next();
});
```

---

## 🔌 API Documentation

### Base URL
```
http://localhost:3001/api
```

### Endpoints

#### 1. Get All Tasks
```http
GET /api/tasks
```

**Response:**
```json
{
  "status": "success",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "title": "Design UI mockups",
      "status": "TODO",
      "projectId": "507f1f77bcf86cd799439010",
      "assigneeId": null,
      "dependsOn": [],
      "createdAt": "2026-07-07T12:00:00Z",
      "updatedAt": "2026-07-07T12:00:00Z"
    }
  ]
}
```

#### 2. Create Task
```http
POST /api/tasks
Content-Type: application/json

{
  "title": "Implement authentication",
  "status": "TODO",
  "projectId": "507f1f77bcf86cd799439010",
  "dependsOn": []
}
```

**Response (201):**
```json
{
  "_id": "507f1f77bcf86cd799439012",
  "title": "Implement authentication",
  "status": "TODO",
  "projectId": "507f1f77bcf86cd799439010",
  "assigneeId": null,
  "dependsOn": [],
  "createdAt": "2026-07-07T12:30:00Z",
  "updatedAt": "2026-07-07T12:30:00Z"
}
```

#### 3. Update Task Status
```http
PATCH /api/tasks/:id/status
Content-Type: application/json

{
  "status": "IN_PROGRESS"
}
```

**Success Response (200):**
```json
{
  "_id": "507f1f77bcf86cd799439012",
  "title": "Implement authentication",
  "status": "IN_PROGRESS",
  "projectId": "507f1f77bcf86cd799439010",
  "assigneeId": null,
  "dependsOn": [],
  "createdAt": "2026-07-07T12:30:00Z",
  "updatedAt": "2026-07-07T12:35:00Z"
}
```

**Error Response (409 - Dependency Conflict):**
```json
{
  "error": "Dependency conflict: Cannot mark as DONE until all dependencies are DONE.",
  "details": {
    "incompleteDependencies": 2
  }
}
```

### Error Responses

| Status | Error | Meaning |
|--------|-------|---------|
| 400 | Bad Request | Invalid input data |
| 404 | Not Found | Task does not exist |
| 409 | Conflict | Business rule violation (e.g., dependency conflict) |
| 500 | Server Error | Internal server error |

---

## 🎨 Design Decisions

### 1. **Monolithic vs Microservices**
**Decision**: Monolithic architecture

**Reasoning**:
- Simplified deployment and development
- Lower operational complexity for current scale
- Easier debugging and monitoring
- Can be refactored to microservices later if needed

### 2. **MongoDB vs Relational Database**
**Decision**: MongoDB (NoSQL Document Database)

**Reasoning**:
- Flexible schema for evolving requirements
- Natural fit for hierarchical task/dependency model
- Superior performance for large document arrays (dependsOn)
- Built-in support for array data types
- Easier horizontal scaling

**Trade-offs**:
- No ACID transactions across collections (used for single documents)
- Potential data duplication vs normalization

### 3. **Kanban Board Statuses**
**Decision**: Fixed 4-stage workflow (TODO → IN_PROGRESS → REVIEW → DONE)

**Reasoning**:
- Clear, intuitive workflow for most teams
- Aligns with Agile best practices
- Easy to understand and visualize
- Can be extended to custom workflows in future

**Alternative Considered**: Dynamic workflow configuration (more complex, deferred to v2)

### 4. **Frontend State Management**
**Decision**: React Hooks (useState, useEffect) without Redux

**Reasoning**:
- Sufficient for current application complexity
- Less boilerplate code
- Automatic 3-second sync acts as source of truth
- Redux can be added if state grows significantly

**When to Migrate to Redux**: If app has 50+ state properties

### 5. **Real-time Data Sync**
**Decision**: Polling (3-second interval) instead of WebSockets

**Reasoning**:
- Simpler implementation without WebSocket infrastructure
- No need for persistent connections
- Sufficient for team workflow use case
- Reduces server resource usage for polling queries

**When to Switch to WebSockets**: If real-time <1s latency is required

### 6. **Dependency Validation**
**Decision**: Server-side enforcement

**Reasoning**:
- Single source of truth for business rules
- Cannot be bypassed by malicious client requests
- Protects data integrity
- Client-side validation provides UX improvement only

### 7. **Styling Approach**
**Decision**: Plain CSS with CSS Variables (Custom Properties)

**Reasoning**:
- No build-time dependency on CSS-in-JS libraries
- Easy theme customization via variables
- Fast development iteration
- Small CSS bundle size
- Professional design system with consistent spacing and colors

**Alternative**: Tailwind CSS would reduce CSS file size further

### 8. **API Design**
**Decision**: RESTful API with resource-based endpoints

**Reasoning**:
- Standard HTTP conventions easy to understand
- Stateless, scalable architecture
- Complies with REST principles
- Good balance between simplicity and functionality

**Alternative Considered**: GraphQL (deferred to v2 if needed)

---

## 🔍 Assumptions

### User Assumptions
1. **Single Project**: Application assumes single project scope (future multi-project support)
2. **Team Size**: Designed for teams of 10-100 people
3. **Task Complexity**: Tasks are relatively independent with simple dependency graphs
4. **Work Hours**: No assumption about 24/7 operation; optimized for business hours

### Technical Assumptions
1. **Network Connectivity**: Frontend-Backend communication over stable HTTP
2. **Client-Side Performance**: Modern browsers (Chrome, Firefox, Safari, Edge) with ES6 support
3. **Server Load**: Moderate traffic with <1000 concurrent users initially
4. **Data Volume**: <100,000 tasks and <10,000 users in initial deployment

### Business Assumptions
1. **Access Control**: Currently no authentication (assumed trusted environment)
2. **Data Privacy**: No encryption at rest (handled by MongoDB Atlas in production)
3. **Audit Trail**: No user-specific activity logging (future requirement)
4. **SLA**: No guaranteed uptime requirement (best effort)

---

## ⚠️ Known Limitations

### Current Limitations

#### Backend
1. **No Authentication**: All endpoints are public (security risk)
2. **Single Dependency Graph**: Cannot handle complex multi-task workflows
3. **No Pagination**: All tasks fetched in single response (scalability limit)
4. **No Validation**: Limited input validation on task creation
5. **No Rate Limiting**: Vulnerable to API abuse
6. **No Logging**: Cannot audit API usage or errors

#### Frontend
1. **No Offline Support**: Requires constant internet connection
2. **No Search/Filter**: Cannot search tasks (must scroll through board)
3. **No Drag-and-Drop**: Status transitions only via button clicks
4. **No Mobile Optimization**: Responsive but not mobile-first
5. **No Error Recovery**: Manual page refresh needed on connection loss
6. **No Accessibility**: Limited keyboard navigation and screen reader support

#### Data
1. **No Circular Dependency Check**: Application can create circular dependencies
2. **No Soft Deletes**: Deleted tasks are permanently removed
3. **No Change History**: Cannot audit task modifications
4. **No Backup Strategy**: No automated backup mechanism documented

---

## 🚧 Future Enhancements

### Phase 2: Core Features
- [ ] User authentication (JWT)
- [ ] Role-based access control (RBAC)
- [ ] Multi-project support
- [ ] Task assignment and teams
- [ ] Comments and discussion threads

### Phase 3: Advanced Features
- [ ] Drag-and-drop interface
- [ ] Advanced search with filters
- [ ] Custom workflows per project
- [ ] Time tracking and estimates
- [ ] Notifications and reminders

### Phase 4: Enterprise Features
- [ ] Audit logging
- [ ] Advanced reporting and analytics
- [ ] Integrations (Slack, GitHub, Jira)
- [ ] Custom workflows and automation
- [ ] SSO/SAML integration

### Phase 5: Performance & Scale
- [ ] Implement pagination
- [ ] Add API rate limiting
- [ ] Database query optimization
- [ ] Caching strategy (Redis)
- [ ] WebSocket for real-time updates

### Phase 6: DevOps & Infrastructure
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Automated testing (Jest, Cypress)
- [ ] Docker containerization
- [ ] Kubernetes deployment
- [ ] Monitoring and alerting
- [ ] Backup and disaster recovery

---

## 📝 Running the Application

### Start Backend
```bash
cd teamflow-backend
npm install
npm run dev
# Runs on http://localhost:3001
```

### Start Frontend
```bash
cd teamflow_frontend
npm install
npm run dev
# Runs on http://localhost:5174
```

### Testing the API
```bash
# Get all tasks
curl http://localhost:3001/api/tasks

# Create a task
curl -X POST http://localhost:3001/api/tasks \
  -H "Content-Type: application/json" \
  -d '{"title":"New Task"}'

# Update task status
curl -X PATCH http://localhost:3001/api/tasks/{id}/status \
  -H "Content-Type: application/json" \
  -d '{"status":"IN_PROGRESS"}'
```

---

## 📚 Additional Resources

- [Architecture Deep Dive](./ARCHITECTURE.md)
- [Database Schema Documentation](./DATABASE_SCHEMA.md)
- [API Reference](./API.md)
- [Contributing Guide](./CONTRIBUTING.md)

---

## 📄 License

This project is licensed under the ISC License - see the LICENSE file for details.

---

## 👥 Team

- **Developer**: Vikram
- **Project**: TeamFlow v1.0
- **Last Updated**: July 7, 2026

---

## 📞 Support

For issues, feature requests, or questions:
1. Check [Known Limitations](#known-limitations)
2. Review [Design Decisions](#design-decisions)
3. Refer to [API Documentation](#-api-documentation)
4. Create an issue in the GitHub repository

---

**Built with ❤️ for efficient team project management**
