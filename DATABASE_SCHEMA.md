# Database Schema & Migration Documentation

## Overview

This document provides detailed information about the TeamFlow database schema, including collection definitions, indexes, migration strategies, and maintenance procedures.

---

## 1. Database Connection

### 1.1 MongoDB Atlas Configuration

```javascript
// server.js
mongoose.connect(
  "mongodb+srv://USERNAME:PASSWORD@cluster0.vtftdhg.mongodb.net/DATABASE_NAME?retryWrites=true&w=majority"
);
```

### 1.2 Connection Parameters

| Parameter | Value | Description |
|-----------|-------|-------------|
| Protocol | mongodb+srv | DNS SRV connection string |
| Cluster | cluster0.vtftdhg | MongoDB Atlas cluster |
| Database | timesplit | Target database name |
| RetryWrites | true | Automatic retry on transient errors |
| Write Concern | majority | Write acknowledged by majority of replicas |
| Auth | SCRAM-SHA-1 | Authentication mechanism |

---

## 2. Collections Schema

### 2.1 Tasks Collection

#### Schema Definition

```javascript
const TaskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Task title is required'],
      trim: true,
      minlength: [1, 'Title cannot be empty'],
      maxlength: [500, 'Title cannot exceed 500 characters'],
      index: true
    },
    
    status: {
      type: String,
      enum: {
        values: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'],
        message: '{VALUE} is not a valid status'
      },
      default: 'TODO',
      index: true
    },
    
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      sparse: true,
      index: true
    },
    
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      sparse: true,
      index: true
    },
    
    dependsOn: {
      type: [mongoose.Schema.Types.ObjectId],
      ref: 'Task',
      default: [],
      validate: {
        validator: async function(value) {
          // Validate no circular dependencies
          if (!value.length) return true;
          
          const circular = await this.constructor.findOne({
            _id: { $in: value },
            dependsOn: { $in: [this._id] }
          });
          
          return !circular;
        },
        message: 'Circular dependency detected'
      }
    }
  },
  {
    timestamps: true,
    collection: 'tasks',
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
  }
);
```

#### Sample Document

```javascript
{
  "_id": ObjectId("607f1f77bcf86cd799439011"),
  "title": "Implement user authentication",
  "status": "IN_PROGRESS",
  "projectId": ObjectId("607f1f77bcf86cd799439010"),
  "assigneeId": ObjectId("607f1f77bcf86cd799439009"),
  "dependsOn": [
    ObjectId("607f1f77bcf86cd799439008"),
    ObjectId("607f1f77bcf86cd799439007")
  ],
  "createdAt": ISODate("2026-07-07T10:00:00.000Z"),
  "updatedAt": ISODate("2026-07-07T12:30:00.000Z")
}
```

#### Field Descriptions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `_id` | ObjectId | Yes | MongoDB automatic primary key |
| `title` | String | Yes | Task description (1-500 chars) |
| `status` | String | No | Current status (Default: TODO) |
| `projectId` | ObjectId | No | References parent project |
| `assigneeId` | ObjectId | No | References assigned user |
| `dependsOn` | ObjectId[] | No | IDs of prerequisite tasks |
| `createdAt` | Date | Auto | Document creation timestamp |
| `updatedAt` | Date | Auto | Last modification timestamp |

#### Validation Rules

```javascript
// Pre-save hooks for validation
TaskSchema.pre('save', async function(next) {
  // Validate dependencies exist
  if (this.dependsOn && this.dependsOn.length > 0) {
    const deps = await this.constructor.find({
      _id: { $in: this.dependsOn }
    });
    
    if (deps.length !== this.dependsOn.length) {
      throw new Error('One or more dependencies do not exist');
    }
  }
  
  next();
});

// Pre-updateOne hook
TaskSchema.pre('updateOne', async function(next) {
  const update = this.getUpdate();
  
  // Prevent status DONE if dependencies not DONE
  if (update.status === 'DONE') {
    const task = await this.model.findOne(this.getQuery());
    
    if (task.dependsOn.length > 0) {
      const incompleteDeps = await this.model.find({
        _id: { $in: task.dependsOn },
        status: { $ne: 'DONE' }
      });
      
      if (incompleteDeps.length > 0) {
        throw new Error('Cannot mark as DONE: dependencies incomplete');
      }
    }
  }
  
  next();
});
```

### 2.2 Users Collection (Future)

#### Schema Definition

```javascript
const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    },
    
    password: {
      type: String,
      required: true,
      minlength: 8,
      select: false // Don't return by default
    },
    
    role: {
      type: String,
      enum: ['admin', 'team_member', 'viewer'],
      default: 'team_member'
    },
    
    avatar: String,
    
    active: {
      type: Boolean,
      default: true,
      index: true
    }
  },
  { timestamps: true }
);

// Hash password before saving
UserSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});
```

### 2.3 Projects Collection (Future)

#### Schema Definition

```javascript
const ProjectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    
    description: String,
    
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    
    members: [{
      userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      role: {
        type: String,
        enum: ['owner', 'lead', 'member'],
        default: 'member'
      }
    }],
    
    status: {
      type: String,
      enum: ['active', 'archived', 'deleted'],
      default: 'active',
      index: true
    }
  },
  { timestamps: true }
);
```

---

## 3. Indexes

### 3.1 Index Strategy

Indexes optimize query performance at the cost of write performance and storage.

#### Single-Field Indexes

```javascript
// tasks collection indexes
db.tasks.createIndex({ status: 1 });           // Fast status filtering
db.tasks.createIndex({ projectId: 1 });        // Fast project lookup
db.tasks.createIndex({ assigneeId: 1 });       // Fast user lookup
db.tasks.createIndex({ createdAt: -1 });       // Fast date sorting
```

#### Compound Indexes

```javascript
// Optimized for common queries
db.tasks.createIndex({ status: 1, createdAt: -1 });
db.tasks.createIndex({ projectId: 1, status: 1 });
db.tasks.createIndex({ assigneeId: 1, status: 1 });
```

#### Sparse Indexes

```javascript
// For nullable fields
db.tasks.createIndex({ assigneeId: 1 }, { sparse: true });
db.tasks.createIndex({ projectId: 1 }, { sparse: true });
```

### 3.2 Index Maintenance

```javascript
// View all indexes on tasks collection
db.tasks.getIndexes();

// Remove index by name
db.tasks.dropIndex('status_1');

// Rebuild all indexes
db.tasks.reIndex();

// Check index usage
db.tasks.aggregate([{ $indexStats: {} }]);
```

---

## 4. Data Growth Projections

### 4.1 Storage Estimation

```
Per Task Document:
  _id:          12 bytes
  title:        ~50 bytes (average)
  status:       20 bytes
  projectId:    12 bytes
  assigneeId:   12 bytes
  dependsOn:    ~96 bytes (average 2 dependencies × 12 bytes + overhead)
  timestamps:   32 bytes
  ─────────────────────
  Total:        ~234 bytes per task

Storage Projection:
  10K tasks    = 2.34 MB
  100K tasks   = 23.4 MB
  1M tasks     = 234 MB
  10M tasks    = 2.34 GB
```

### 4.2 Query Performance Impact

| Task Count | Query Time (approx) | Recommendation |
|-----------|-------------------|-----------------|
| 1K - 10K | < 10ms | No optimization needed |
| 10K - 100K | 10-50ms | Consider pagination |
| 100K - 1M | 50-200ms | Implement caching |
| 1M+ | 200ms+ | Sharding required |

---

## 5. Data Backup & Recovery

### 5.1 MongoDB Atlas Backups

```javascript
// Automated Snapshots (Every 6 hours)
- Kept for 7 days
- Point-in-time restore available
- No manual intervention needed

// Manual Backup
mongodump --uri="mongodb+srv://user:pass@cluster.mongodb.net/database"
// Creates dump/database directory with BSON files
```

### 5.2 Restore Procedure

```javascript
// Restore from backup
mongorestore --uri="mongodb+srv://user:pass@cluster.mongodb.net/database" \
             --dir=dump/database

// Restore specific collection
mongorestore --uri="mongodb+srv://user:pass@cluster.mongodb.net/database" \
             --nsInclude="database.tasks" \
             --dir=dump
```

---

## 6. Migration Strategy

### 6.1 Schema Evolution

#### Migration 1: Initial Schema (V1.0)
```javascript
// mongo migrate-up --name=001_create_tasks_collection

db.createCollection('tasks', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['title', 'status'],
      properties: {
        title: { bsonType: 'string' },
        status: { enum: ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'] },
        dependsOn: { bsonType: 'array' }
      }
    }
  }
});
```

#### Migration 2: Add Indexes (V1.0)
```javascript
// mongo migrate-up --name=002_add_indexes

db.tasks.createIndex({ status: 1 });
db.tasks.createIndex({ createdAt: -1 });
db.tasks.createIndex({ projectId: 1 });
```

#### Migration 3: Create Users Collection (V2.0)
```javascript
// mongo migrate-up --name=003_create_users_collection

db.createCollection('users', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['name', 'email'],
      properties: {
        name: { bsonType: 'string' },
        email: { bsonType: 'string' },
        role: { enum: ['admin', 'team_member', 'viewer'] }
      }
    }
  }
});

db.users.createIndex({ email: 1 }, { unique: true });
```

### 6.2 Data Migration Example

```javascript
// Migrate assigneeId from string to ObjectId
db.tasks.updateMany(
  { assigneeId: { $type: 'string' } },
  [
    {
      $set: {
        assigneeId: { $toObjectId: '$assigneeId' }
      }
    }
  ]
);
```

### 6.3 Rollback Procedure

```javascript
// If migration fails, rollback to previous state
db.tasks.deleteMany({ createdAt: { $gte: ISODate('2026-07-07') } });

// Or restore from backup
mongorestore --restoreDbfsOplogFile=oplog.bson
```

---

## 7. Data Consistency & Integrity

### 7.1 Referential Integrity

```javascript
// Check for orphaned references
db.tasks.aggregate([
  {
    $lookup: {
      from: 'users',
      localField: 'assigneeId',
      foreignField: '_id',
      as: 'assignee'
    }
  },
  {
    $match: {
      assignee: { $size: 0 }
    }
  }
]);

// Output: Tasks with non-existent assignee
```

### 7.2 Circular Dependency Prevention

```javascript
// Function to check for circular dependencies
async function hasCircularDependency(taskId, visited = new Set()) {
  if (visited.has(taskId)) return true;
  
  visited.add(taskId);
  const task = await Task.findById(taskId);
  
  if (!task.dependsOn.length) return false;
  
  for (const depId of task.dependsOn) {
    if (await hasCircularDependency(depId, new Set(visited))) {
      return true;
    }
  }
  
  return false;
}

// Validate before saving
TaskSchema.pre('save', async function(next) {
  if (this.dependsOn.length > 0) {
    if (await hasCircularDependency(this._id)) {
      throw new Error('Circular dependency detected');
    }
  }
  next();
});
```

### 7.3 Transaction Support (Future)

```javascript
// MongoDB 4.0+ supports multi-document ACID transactions
const session = await mongoose.startSession();
session.startTransaction();

try {
  const task1 = await Task.create([{ title: 'Task 1' }], { session });
  const task2 = await Task.create([{ title: 'Task 2', dependsOn: [task1._id] }], { session });
  
  await session.commitTransaction();
} catch (error) {
  await session.abortTransaction();
  throw error;
} finally {
  await session.endSession();
}
```

---

## 8. Performance Tuning

### 8.1 Query Optimization

#### Before (Slow)
```javascript
// O(n) full collection scan
db.tasks.find({ title: 'Design UI' });  // No index on title for partial matches
```

#### After (Fast)
```javascript
// O(log n) index seek
db.tasks.createIndex({ title: 'text' });
db.tasks.find({ $text: { $search: 'Design UI' } });
```

### 8.2 Aggregation Pipeline Optimization

```javascript
// Optimize: Filter early, project late
db.tasks.aggregate([
  // Stage 1: Match (filter early)
  { $match: { status: 'TODO', assigneeId: ObjectId('...') } },
  
  // Stage 2: Sort (use index if available)
  { $sort: { createdAt: -1 } },
  
  // Stage 3: Limit
  { $limit: 100 },
  
  // Stage 4: Lookup (join after filtering)
  {
    $lookup: {
      from: 'users',
      localField: 'assigneeId',
      foreignField: '_id',
      as: 'assignee'
    }
  },
  
  // Stage 5: Project (select fields last)
  {
    $project: {
      title: 1,
      status: 1,
      assignee: 1
    }
  }
]);
```

### 8.3 Connection Pool Tuning

```javascript
// Mongoose connection options
mongoose.connect(uri, {
  maxPoolSize: 10,        // Default
  minPoolSize: 5,         // Keep connections open
  maxIdleTimeMS: 30000,   // Close idle connections
  socketTimeoutMS: 45000, // Socket timeout
});
```

---

## 9. Monitoring & Alerts

### 9.1 Key Metrics to Monitor

```javascript
// Collection size
db.tasks.stats().size;  // Bytes used by collection

// Index size
db.tasks.stats().totalIndexSize;  // Bytes used by indexes

// Document count
db.tasks.countDocuments();

// Average document size
db.tasks.stats().avgObjSize;

// Query performance
db.tasks.explain('executionStats').find({ status: 'TODO' });
```

### 9.2 Health Check Queries

```javascript
// Check connection
db.adminCommand({ ping: 1 });

// List slow queries
db.system.profile.find({ millis: { $gt: 100 } }).limit(5);

// Check replication lag
rs.status();

// Storage info
db.dbStats();
```

---

## 10. Troubleshooting

### 10.1 Common Issues & Solutions

| Issue | Cause | Solution |
|-------|-------|----------|
| Slow queries | Missing indexes | Analyze query pattern, create index |
| High memory | Large result sets | Implement pagination, limit fields |
| Connection timeout | Pool exhausted | Increase maxPoolSize |
| Data inconsistency | Missing validation | Add schema validators |
| Circular dependencies | No prevention | Implement circular check |

### 10.2 Debug Commands

```javascript
// Profile slow queries
db.setProfilingLevel(1, { slowms: 100 });

// View recent queries
db.system.profile.find().limit(5).sort({ ts: -1 }).pretty();

// Explain query plan
db.tasks.find({ status: 'TODO' }).explain('executionStats');

// Check index effectiveness
db.tasks.aggregate([{ $indexStats: {} }]);
```

---

## 11. Compliance & Data Governance

### 11.1 Data Retention Policy

```javascript
// Delete tasks older than 2 years
db.tasks.deleteMany({
  createdAt: { $lt: new Date(new Date().setFullYear(new Date().getFullYear() - 2)) }
});

// Create TTL index (auto-delete after 30 days of inactivity)
db.tasks.createIndex(
  { updatedAt: 1 },
  { expireAfterSeconds: 2592000 }  // 30 days
);
```

### 11.2 Data Privacy (Future)

```javascript
// Field-level encryption for sensitive data
const encryptedSchema = new mongoose.Schema({
  email: encrypt.String,  // Automatically encrypted
  password: encrypt.String,
  // Other fields unencrypted
});
```

---

## Conclusion

This comprehensive schema documentation ensures:
- **Consistency**: Clear structure for all developers
- **Maintainability**: Easy to understand and modify
- **Performance**: Proper indexing and optimization
- **Scalability**: Room for growth and evolution
- **Reliability**: Backup, recovery, and monitoring procedures

**Version**: 1.0  
**Last Updated**: July 7, 2026  
**Next Review**: After major migration or 100K documents milestone
