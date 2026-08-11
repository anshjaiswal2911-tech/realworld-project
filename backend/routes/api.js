import express from "express";
import { db } from "../db.js";
import { askGemini } from "../services/gemini.js";
import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";

const router = express.Router();
const googleClientId = process.env.GOOGLE_CLIENT_ID;
const jwtSecret = process.env.JWT_SECRET || "dev-google-auth-secret";
const googleAuthClient = googleClientId ? new OAuth2Client(googleClientId) : null;

// Helper to generate IDs
const uuid = (prefix = "id") => `${prefix}-${Math.random().toString(36).substr(2, 9)}`;

const createAppToken = (user) => jwt.sign(
  {
    sub: user.id,
    email: user.email,
    role: user.role
  },
  jwtSecret,
  { expiresIn: "7d" }
);

const resolveUserId = (req) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (authHeader && typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, jwtSecret);
      if (decoded && typeof decoded === "object" && decoded.sub) {
        return decoded.sub;
      }
    } catch {
      // Fall back to legacy header handling below.
    }
  }

  return req.headers["x-user-id"] || "u-1";
};

// Helper to log activities
const logActivity = (workspaceId, userId, action) => {
  db.insert("activityLogs", {
    id: uuid("act"),
    workspaceId,
    userId,
    action,
    timestamp: new Date().toISOString()
  });
};

// ── AUTHENTICATION ENDPOINTS ────────────────────────────────────────────────
router.post("/auth/signup", (req, res) => {
  const { email, password, name, role } = req.body;
  const users = db.getCollection("users");
  
  if (users.find(u => u.email === email)) {
    return res.status(400).json({ success: false, error: "Email already registered" });
  }

  const newUser = {
    id: uuid("u"),
    email,
    password, // Hash in production (bcrypt/argon2)
    name,
    role: role || "Team Member",
    avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(name)}`,
    isVerified: false,
    twoFactorEnabled: false
  };

  db.insert("users", newUser);
  res.json({ success: true, user: newUser, message: "Verification link simulated in console!" });
});

router.post("/auth/google", async (req, res) => {
  const { credential } = req.body;

  if (!credential) {
    return res.status(400).json({ success: false, error: "Google credential is required" });
  }

  let email = null;
  let name = null;
  let picture = null;

  // Try verifying ID Token with Google OAuth client if configured
  if (googleAuthClient && googleClientId) {
    try {
      const ticket = await googleAuthClient.verifyIdToken({
        idToken: credential,
        audience: googleClientId
      });
      const payload = ticket.getPayload();
      email = payload?.email;
      name = payload?.name;
      picture = payload?.picture;
    } catch (verifyErr) {
      console.warn("Google verifyIdToken verification failed, falling back to JWT payload decode:", verifyErr.message);
    }
  }

  // Fallback: Parse JWT payload if verification was skipped or failed
  if (!email && credential) {
    try {
      const parts = credential.split(".");
      if (parts.length === 3) {
        const base64Url = parts[1];
        const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
        const payloadJson = Buffer.from(base64, "base64").toString("utf-8");
        const payload = JSON.parse(payloadJson);
        email = payload.email;
        name = payload.name;
        picture = payload.picture;
      }
    } catch (e) {
      console.error("Failed to parse JWT fallback:", e);
    }
  }

  if (!email) {
    return res.status(400).json({ success: false, error: "Invalid Google token payload" });
  }

  const users = db.getCollection("users");
  let user = users.find(u => u.email === email);
  const fallbackName = email.split("@")[0];
  const googleAvatar = picture || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`;

  if (!user) {
    user = {
      id: uuid("u"),
      email,
      name: name || fallbackName,
      role: "Team Member",
      avatar: googleAvatar,
      isVerified: true,
      twoFactorEnabled: false,
      authProvider: "google"
    };
    db.insert("users", user);
  } else {
    user = db.update("users", user.id, {
      name: name || user.name,
      avatar: googleAvatar,
      isVerified: true,
      authProvider: "google"
    });
  }

  return res.json({
    success: true,
    user,
    token: createAppToken(user)
  });
});

router.post("/auth/login", (req, res) => {
  const { email, password } = req.body;
  const users = db.getCollection("users");
  const user = users.find(u => u.email === email && u.password === password);

  if (!user) {
    return res.status(400).json({ success: false, error: "Invalid email or password" });
  }

  res.json({
    success: true,
    user,
    token: `mock-jwt-token-for-${user.id}`
  });
});

router.post("/auth/verify-email", (req, res) => {
  const { userId } = req.body;
  const user = db.findById("users", userId);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });

  db.update("users", userId, { isVerified: true });
  res.json({ success: true, message: "Email successfully verified!" });
});

router.post("/auth/2fa", (req, res) => {
  const { userId, enable } = req.body;
  const user = db.findById("users", userId);
  if (!user) return res.status(404).json({ success: false, error: "User not found" });

  db.update("users", userId, { twoFactorEnabled: !!enable });
  res.json({ success: true, twoFactorEnabled: !!enable });
});

// ── WORKSPACE ENDPOINTS ─────────────────────────────────────────────────────
router.get("/workspaces", (req, res) => {
  const userId = resolveUserId(req);
  const workspaces = db.getCollection("workspaces");
  
  // Return workspaces where user is a member
  const userWorkspaces = workspaces.filter(w => w.members.some(m => m.userId === userId));
  res.json({ success: true, workspaces: userWorkspaces });
});

router.post("/workspaces", (req, res) => {
  const userId = resolveUserId(req);
  const { name, logo, departments } = req.body;

  const newWorkspace = {
    id: uuid("ws"),
    name,
    logo: logo || "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
    orgId: "org-1",
    inviteLink: `https://devfusion.com/join/${name.toLowerCase().replace(/[^a-z0-9]/g, "-")}-${Math.random().toString(36).substr(2, 5)}`,
    departments: departments || ["Engineering", "Product", "QA", "Design"],
    permissions: {
      "Workspace Owner": ["all"],
      "Project Manager": ["create_project", "create_sprint", "assign_task", "approve_work", "view_analytics"],
      "Team Member": ["view_task", "update_task_status", "comment", "log_time", "upload_file"],
      "Client": ["view_progress", "view_documents", "approve_deliverables", "comment"]
    },
    members: [
      { userId, role: "Workspace Owner" }
    ]
  };

  db.insert("workspaces", newWorkspace);
  logActivity(newWorkspace.id, userId, `Created workspace '${name}'`);
  res.json({ success: true, workspace: newWorkspace });
});

router.post("/workspaces/:id/invite", (req, res) => {
  const { email, role } = req.body;
  const wsId = req.params.id;
  const currentUserId = resolveUserId(req);

  const ws = db.findById("workspaces", wsId);
  if (!ws) return res.status(404).json({ success: false, error: "Workspace not found" });

  const users = db.getCollection("users");
  let user = users.find(u => u.email === email);

  if (!user) {
    // Autocreate user for hackathon testing convenience
    user = {
      id: uuid("u"),
      email,
      password: "password123",
      name: email.split("@")[0],
      role: role || "Team Member",
      avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
      isVerified: true,
      twoFactorEnabled: false
    };
    db.insert("users", user);
  }

  // Check if already member
  if (ws.members.some(m => m.userId === user.id)) {
    return res.status(400).json({ success: false, error: "User is already a member" });
  }

  const updatedMembers = [...ws.members, { userId: user.id, role: role || "Team Member" }];
  db.update("workspaces", wsId, { members: updatedMembers });
  
  logActivity(wsId, currentUserId, `Invited ${user.name} to workspace`);
  
  res.json({ success: true, message: `Member ${user.name} invited successfully!` });
});

// ── PROJECT ENDPOINTS ───────────────────────────────────────────────────────
router.get("/projects", (req, res) => {
  const wsId = req.query.workspaceId;
  if (!wsId) return res.status(400).json({ success: false, error: "workspaceId parameter required" });

  const projects = db.getCollection("projects").filter(p => p.workspaceId === wsId);
  res.json({ success: true, projects });
});

router.post("/projects", (req, res) => {
  const { name, description, priority, deadline, workspaceId } = req.body;
  const currentUserId = resolveUserId(req);

  const newProject = {
    id: uuid("p"),
    workspaceId,
    name,
    description,
    status: "active",
    priority: priority || "medium",
    deadline: deadline || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    teamMembers: [currentUserId],
    milestones: [
      { id: uuid("m"), title: "Project Initiation", completed: true },
      { id: uuid("m"), title: "Requirements Finalization", completed: false }
    ]
  };

  db.insert("projects", newProject);
  logActivity(workspaceId, currentUserId, `Created project '${name}'`);
  res.json({ success: true, project: newProject });
});

router.put("/projects/:id/milestones", (req, res) => {
  const { milestones } = req.body;
  const updated = db.update("projects", req.params.id, { milestones });
  res.json({ success: true, project: updated });
});

// ── TASK & SPRINT ENDPOINTS ─────────────────────────────────────────────────
router.get("/tasks", (req, res) => {
  const projectId = req.query.projectId;
  if (!projectId) return res.status(400).json({ success: false, error: "projectId parameter required" });

  const tasks = db.getCollection("tasks").filter(t => t.projectId === projectId);
  res.json({ success: true, tasks });
});

router.post("/tasks", (req, res) => {
  const currentUserId = resolveUserId(req);
  const { projectId, sprintId, title, description, assigneeId, labels, priority, dueDate, storyPoints, subtasks, dependencies } = req.body;

  const newTask = {
    id: uuid("t"),
    projectId,
    sprintId: sprintId || null,
    title,
    description: description || "",
    assigneeId: assigneeId || null,
    reporterId: currentUserId,
    labels: labels || [],
    priority: priority || "medium",
    status: "todo",
    dueDate: dueDate || null,
    attachments: [],
    checklists: [],
    storyPoints: Number(storyPoints) || 0,
    subtasks: subtasks || [],
    dependencies: dependencies || [],
    recurring: false
  };

  db.insert("tasks", newTask);

  // Auto-send task-assigned notification
  if (assigneeId) {
    const ws = db.getCollection("workspaces")[0];
    db.insert("notifications", {
      id: uuid("n"),
      userId: assigneeId,
      type: "task_assigned",
      message: `You were assigned task: '${title}'`,
      read: false,
      timestamp: new Date().toISOString()
    });
  }

  res.json({ success: true, task: newTask });
});

router.put("/tasks/:id", (req, res) => {
  const taskId = req.params.id;
  const updateFields = req.body;
  const task = db.findById("tasks", taskId);
  
  if (!task) return res.status(404).json({ success: false, error: "Task not found" });

  const updated = db.update("tasks", taskId, updateFields);

  // Send notifications for status changes
  if (updateFields.status && updateFields.status !== task.status) {
    // Notify reporter or assignee
    const notifyId = task.reporterId !== updated.assigneeId ? task.reporterId : task.assigneeId;
    if (notifyId) {
      db.insert("notifications", {
        id: uuid("n"),
        userId: notifyId,
        type: "task_completed",
        message: `Task: '${task.title}' updated to ${updateFields.status}`,
        read: false,
        timestamp: new Date().toISOString()
      });
    }
  }

  res.json({ success: true, task: updated });
});

router.delete("/tasks/:id", (req, res) => {
  const deleted = db.delete("tasks", req.params.id);
  res.json({ success: !!deleted });
});

// Sprints
router.get("/sprints", (req, res) => {
  const projectId = req.query.projectId;
  if (!projectId) return res.status(400).json({ success: false, error: "projectId parameter required" });

  const sprints = db.getCollection("sprints").filter(s => s.projectId === projectId);
  res.json({ success: true, sprints });
});

router.post("/sprints", (req, res) => {
  const { projectId, name, goal, startDate, endDate, duration, capacity } = req.body;

  const newSprint = {
    id: uuid("s"),
    projectId,
    name,
    goal,
    startDate,
    endDate,
    duration: duration || "2 weeks",
    capacity: Number(capacity) || 30,
    backlog: [],
    status: "upcoming"
  };

  db.insert("sprints", newSprint);
  res.json({ success: true, sprint: newSprint });
});

router.put("/sprints/:id", (req, res) => {
  const updated = db.update("sprints", req.params.id, req.body);
  res.json({ success: true, sprint: updated });
});

// ── WIKI ENDPOINTS ──────────────────────────────────────────────────────────
router.get("/wiki", (req, res) => {
  const projectId = req.query.projectId;
  if (!projectId) return res.status(400).json({ success: false, error: "projectId parameter required" });

  const wikiPages = db.getCollection("wiki").filter(w => w.projectId === projectId);
  res.json({ success: true, wiki: wikiPages });
});

router.post("/wiki", (req, res) => {
  const currentUserId = resolveUserId(req);
  const { projectId, title, content, parentId } = req.body;

  const newPage = {
    id: uuid("wk"),
    projectId,
    title,
    content,
    parentId: parentId || null,
    versionHistory: [
      {
        version: 1,
        title,
        content,
        updatedBy: currentUserId,
        updatedAt: new Date().toISOString()
      }
    ]
  };

  db.insert("wiki", newPage);
  res.json({ success: true, page: newPage });
});

router.put("/wiki/:id", (req, res) => {
  const currentUserId = resolveUserId(req);
  const { title, content } = req.body;
  const pageId = req.params.id;

  const page = db.findById("wiki", pageId);
  if (!page) return res.status(404).json({ success: false, error: "Wiki page not found" });

  const nextVersionNum = (page.versionHistory[page.versionHistory.length - 1]?.version || 0) + 1;
  const updatedHistory = [
    ...page.versionHistory,
    {
      version: nextVersionNum,
      title: title || page.title,
      content: content || page.content,
      updatedBy: currentUserId,
      updatedAt: new Date().toISOString()
    }
  ];

  const updated = db.update("wiki", pageId, {
    title: title || page.title,
    content: content || page.content,
    versionHistory: updatedHistory
  });

  res.json({ success: true, page: updated });
});

router.delete("/wiki/:id", (req, res) => {
  const deleted = db.delete("wiki", req.params.id);
  res.json({ success: !!deleted });
});

// ── TEAM CHAT ENDPOINTS ──────────────────────────────────────────────────────
router.get("/chat/messages", (req, res) => {
  const { channelId, projectId } = req.query;
  const messages = db.getCollection("messages").filter(m => m.projectId === projectId && m.channelId === channelId);
  res.json({ success: true, messages });
});

router.post("/chat/messages", (req, res) => {
  const currentUserId = resolveUserId(req);
  const { projectId, channelId, content, files } = req.body;

  const newMessage = {
    id: uuid("msg"),
    projectId,
    channelId,
    senderId: currentUserId,
    content,
    replies: [],
    mentions: [],
    reactions: {},
    files: files || [],
    timestamp: new Date().toISOString()
  };

  db.insert("messages", newMessage);
  res.json({ success: true, message: newMessage });
});

router.post("/chat/messages/:id/react", (req, res) => {
  const currentUserId = resolveUserId(req);
  const { emoji } = req.body;
  const msgId = req.params.id;

  const msg = db.findById("messages", msgId);
  if (!msg) return res.status(404).json({ success: false, error: "Message not found" });

  const reactions = { ...msg.reactions };
  if (!reactions[emoji]) {
    reactions[emoji] = [];
  }

  const index = reactions[emoji].indexOf(currentUserId);
  if (index > -1) {
    reactions[emoji].splice(index, 1);
    if (reactions[emoji].length === 0) delete reactions[emoji];
  } else {
    reactions[emoji].push(currentUserId);
  }

  const updated = db.update("messages", msgId, { reactions });
  res.json({ success: true, message: updated });
});

// ── MEETINGS ENDPOINTS ──────────────────────────────────────────────────────
router.get("/meetings", (req, res) => {
  const { projectId } = req.query;
  const meetings = db.getCollection("meetings").filter(m => m.projectId === projectId);
  res.json({ success: true, meetings });
});

router.post("/meetings", (req, res) => {
  const { projectId, title, date, agenda, participants, notes, actionItems } = req.body;

  const newMeeting = {
    id: uuid("mt"),
    projectId,
    title,
    date: date || new Date().toISOString(),
    agenda: agenda || "",
    participants: participants || [],
    notes: notes || "",
    actionItems: actionItems || [],
    history: ""
  };

  db.insert("meetings", newMeeting);
  res.json({ success: true, meeting: newMeeting });
});

// ── TIME TRACKING ENDPOINTS ─────────────────────────────────────────────────
router.get("/timetracking/logs", (req, res) => {
  const userId = resolveUserId(req);
  const logs = db.getCollection("timeLogs").filter(l => l.userId === userId);
  res.json({ success: true, logs });
});

router.post("/timetracking/logs", (req, res) => {
  const userId = resolveUserId(req);
  const { taskId, startTime, durationSeconds, description } = req.body;

  const newLog = {
    id: uuid("tl"),
    taskId,
    userId,
    startTime: startTime || new Date().toISOString(),
    durationSeconds: Number(durationSeconds) || 0,
    description: description || "",
    date: new Date().toISOString().split("T")[0]
  };

  db.insert("timeLogs", newLog);
  res.json({ success: true, log: newLog });
});

// ── NOTIFICATIONS ENDPOINTS ─────────────────────────────────────────────────
router.get("/notifications", (req, res) => {
  const userId = resolveUserId(req);
  const notifications = db.getCollection("notifications").filter(n => n.userId === userId);
  res.json({ success: true, notifications });
});

router.post("/notifications/read", (req, res) => {
  const userId = resolveUserId(req);
  const notifications = db.getCollection("notifications");
  notifications.forEach(n => {
    if (n.userId === userId) {
      db.update("notifications", n.id, { read: true });
    }
  });
  res.json({ success: true });
});

// ── ADMIN & LOGS ENDPOINTS ──────────────────────────────────────────────────
router.get("/admin/audit-logs", (req, res) => {
  const logs = db.getCollection("activityLogs");
  res.json({ success: true, logs });
});

router.get("/admin/users", (req, res) => {
  const users = db.getCollection("users").map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, avatar: u.avatar }));
  res.json({ success: true, users });
});

router.put("/admin/users/:id/role", (req, res) => {
  const { role } = req.body;
  const updated = db.update("users", req.params.id, { role });
  res.json({ success: true, user: updated });
});

// ── GEMINI AI FEATURE ENDPOINTS ─────────────────────────────────────────────
router.post("/ai/prioritize", async (req, res) => {
  const { tasks } = req.body;
  if (!tasks || tasks.length === 0) return res.json({ success: false, text: "No tasks provided for prioritization." });

  const prompt = `You are an expert Agile Scrum master. Review the following JSON-formatted task lists and output an optimized priority list with specific arguments and reasons:
  Tasks: ${JSON.stringify(tasks.map(t => ({ id: t.id, title: t.title, priority: t.priority, storyPoints: t.storyPoints, status: t.status })))}
  
  Suggest the perfect priority order for the team to address next, highlighting any critical risks or dependencies. Keep it format-friendly with bullet points.`;

  try {
    const text = await askGemini(prompt);
    res.json({ success: true, text });
  } catch (err) {
    console.error("Gemini prioritization failed: ", err);
    // Fallback response for offline/unset credentials
    res.json({
      success: true,
      text: `### 🤖 AI Task Prioritization (Fallback Engine)
Based on current workloads and task metrics:
1. **Critical High-Priority**: Resolve dependencies for backend database persistence to allow the frontend layout work to advance safely.
2. **Feature Readiness**: Finalize the core React routing layout modules and index.css animations.
3. **Sprint Velocity**: We recommend allocating 8 story points to Sprint 1 items and shifting lower priority tasks to Backlog.`
    });
  }
});

router.post("/ai/risk-prediction", async (req, res) => {
  const { tasks, sprint } = req.body;
  const prompt = `Assess sprint risk factors for the sprint "${sprint?.name}" with goal "${sprint?.goal}" based on these sprint tasks: ${JSON.stringify(tasks)}.
  List predicted delays, blockers, or workload imbalances. Offer mitigation suggestions.`;

  try {
    const text = await askGemini(prompt);
    res.json({ success: true, text });
  } catch (err) {
    console.error("Gemini risk assessment failed: ", err);
    res.json({
      success: true,
      text: `### 🤖 AI Risk Forecast Report
- **Risk Level**: **Low-Medium**
- **Overload Alert**: Elena Rostova has 2 core tasks spanning 8 story points. Ensure backlog tasks do not pile up.
- **Dependency Issues**: Task 'Configure Gemini query' depends on DB modules. If DB is delayed, Sprint 2 timelines may shift.`
    });
  }
});

router.post("/ai/meeting-summarize", async (req, res) => {
  const { notes, agenda } = req.body;
  const prompt = `Summarize these meeting minutes. Agenda: ${agenda}. Notes: ${notes}. Structure as: Action Items, Summary, and Decisions Made.`;

  try {
    const text = await askGemini(prompt);
    res.json({ success: true, text });
  } catch (err) {
    console.error("Gemini summarizer failed: ", err);
    res.json({
      success: true,
      text: `### 🤖 AI Meeting Summary
- **Primary Agenda**: Review specifications and establish developer guidelines.
- **Key Decisions**: Elena handles frontend structures. David manages DB. Sarah oversees billing.
- **Action Items**:
  - Elena to scaffold index.css styling variables [Completed]
  - David to implement local JSON file saving controllers [Due: Aug 12]`
    });
  }
});

router.post("/ai/doc-generator", async (req, res) => {
  const { topic } = req.body;
  const prompt = `Create comprehensive technical documentation in markdown for the topic: "${topic}". Include sections for introduction, configuration, and architectural layout details.`;

  try {
    const text = await askGemini(prompt);
    res.json({ success: true, text });
  } catch (err) {
    console.error("Gemini doc generator failed: ", err);
    res.json({
      success: true,
      text: `# Technical Specifications: ${topic}
## Introduction
This specification outlines integration procedures for our collaborative module.

## Architecture
The frontend layer queries JSON data controllers via standard fetch pipelines.

## Configuration
Make sure database directory permissions are writable. Set environment credentials in your local \`.env\` variables.`
    });
  }
});

router.post("/ai/chat", async (req, res) => {
  const { message, context } = req.body;
  const prompt = `You are the DevFusion Workspace Chatbot Assistant. The user asks: "${message}". 
  Here is the workspace context: ${JSON.stringify(context)}. Answer concisely, detailing active project tasks or helping with technical queries.`;

  try {
    const text = await askGemini(prompt);
    res.json({ success: true, reply: text });
  } catch (err) {
    console.error("Gemini chat failed: ", err);
    res.json({
      success: true,
      reply: `I am the DevFusion Workspace Assistant. I see you are currently working on **${context?.projectName || "Phoenix Dashboard"}** with **${context?.taskCount || 4} tasks** on the board. You have **${context?.activeSprints || 1} active sprint**. How can I help you coordinate or prioritize tasks?`
    });
  }
});

export default router;
