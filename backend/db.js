import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_DIR = path.join(__dirname, "data");
const DB_FILE = path.join(DB_DIR, "db.json");

// Ensure data directory exists
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

// Initial Seed Data
const DEFAULT_DATA = {
  users: [
    { id: "u-1", email: "owner@devfusion.com", password: "password123", name: "Sarah Jenkins", role: "Workspace Owner", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150", isVerified: true, twoFactorEnabled: false },
    { id: "u-2", email: "pm@devfusion.com", password: "password123", name: "David Chen", role: "Project Manager", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150", isVerified: true, twoFactorEnabled: false },
    { id: "u-3", email: "member@devfusion.com", password: "password123", name: "Elena Rostova", role: "Team Member", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150", isVerified: true, twoFactorEnabled: false },
    { id: "u-4", email: "client@devfusion.com", password: "password123", name: "Mark Zuckerberg", role: "Client", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150", isVerified: true, twoFactorEnabled: false },
    { id: "u-5", email: "admin@devfusion.com", password: "password123", name: "Alex Mercer", role: "Admin", avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150", isVerified: true, twoFactorEnabled: false }
  ],
  organizations: [
    { id: "org-1", name: "DevFusion Enterprise", billingPlan: "Enterprise", workspaces: ["ws-1"] }
  ],
  workspaces: [
    {
      id: "ws-1",
      name: "Acme Tech Lab",
      logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
      orgId: "org-1",
      inviteLink: "https://devfusion.com/join/acme-lab-xyz",
      departments: ["Engineering", "Product", "QA", "Design"],
      permissions: {
        "Workspace Owner": ["all"],
        "Project Manager": ["create_project", "create_sprint", "assign_task", "approve_work", "view_analytics"],
        "Team Member": ["view_task", "update_task_status", "comment", "log_time", "upload_file"],
        "Client": ["view_progress", "view_documents", "approve_deliverables", "comment"]
      },
      members: [
        { userId: "u-1", role: "Workspace Owner" },
        { userId: "u-2", role: "Project Manager" },
        { userId: "u-3", role: "Team Member" },
        { userId: "u-4", role: "Client" }
      ]
    }
  ],
  projects: [
    {
      id: "p-1",
      workspaceId: "ws-1",
      name: "Phoenix Dashboard v2",
      description: "Next-gen administrative dashboard containing Jira features, Kanban boards, calendar views, collaborative Notion-like wikis, and AI productivity tools.",
      status: "active",
      priority: "high",
      deadline: "2026-09-30",
      teamMembers: ["u-1", "u-2", "u-3", "u-4"],
      milestones: [
        { id: "m-1", title: "API Architecture Design", completed: true },
        { id: "m-2", title: "Interactive UI & Dark Mode integration", completed: true },
        { id: "m-3", title: "Gemini AI Task Prioritization & Search", completed: false },
        { id: "m-4", title: "Production Beta Release", completed: false }
      ]
    }
  ],
  sprints: [
    {
      id: "s-1",
      projectId: "p-1",
      name: "Sprint 1: Foundation & Core Layout",
      goal: "Finalize high-fidelity dashboard views, authentication controls, and JSON local persistence layer API endpoints.",
      startDate: "2026-08-01",
      endDate: "2026-08-14",
      duration: "2 weeks",
      capacity: 40,
      backlog: ["t-1", "t-2", "t-3"],
      status: "active"
    },
    {
      id: "s-2",
      projectId: "p-1",
      name: "Sprint 2: AI & Custom Drag-and-Drop Column Boards",
      goal: "Implement Gemini prompt tuning for risk assessment, dashboard summaries, and drag-and-drop customization.",
      startDate: "2026-08-15",
      endDate: "2026-08-28",
      duration: "2 weeks",
      capacity: 35,
      backlog: ["t-4", "t-5"],
      status: "upcoming"
    }
  ],
  tasks: [
    {
      id: "t-1",
      projectId: "p-1",
      sprintId: "s-1",
      title: "Design core project dashboard layout",
      description: "Create an adaptive, premium Dark & Light theme viewport layout featuring a slide-out main navigation system, unified Cmd+K command search palette, and dynamic glassmorphism widgets.",
      assigneeId: "u-3",
      reporterId: "u-2",
      labels: ["UI/UX", "Vite"],
      priority: "high",
      status: "in_progress",
      dueDate: "2026-08-12",
      attachments: ["dashboard_spec_v1.pdf"],
      checklists: [
        { id: "tc-1", text: "Integrate tailwind-v4 variables in css file", completed: true },
        { id: "tc-2", text: "Build collapsible menu navigation side drawer", completed: true },
        { id: "tc-3", text: "Wire dashboard widgets to server-side telemetry", completed: false }
      ],
      storyPoints: 5,
      subtasks: [
        { id: "sub-1", title: "Create SVG chart components", completed: true },
        { id: "sub-2", title: "Map mock events feed list", completed: false }
      ],
      dependencies: [],
      recurring: false
    },
    {
      id: "t-2",
      projectId: "p-1",
      sprintId: "s-1",
      title: "Write database persistence services",
      description: "Formulate db.json wrapper controllers to enable permanent file-system operations on workspace items, audit listings, wikis, and chat histories.",
      assigneeId: "u-2",
      reporterId: "u-1",
      labels: ["Backend", "Express"],
      priority: "critical",
      status: "todo",
      dueDate: "2026-08-11",
      attachments: [],
      checklists: [
        { id: "tc-4", text: "Establish JSON loading/saving triggers", completed: true },
        { id: "tc-5", text: "Set mock database fallback initialization seed", completed: true }
      ],
      storyPoints: 8,
      subtasks: [],
      dependencies: [],
      recurring: false
    },
    {
      id: "t-3",
      projectId: "p-1",
      sprintId: "s-1",
      title: "Establish Slack-like messaging module",
      description: "Structure room lists, channels, DMs, thread menus, and reactive emoji emojis. Polling mechanisms are set up to mock real-time message exchange.",
      assigneeId: "u-3",
      reporterId: "u-3",
      labels: ["Chat", "REST"],
      priority: "medium",
      status: "completed",
      dueDate: "2026-08-08",
      attachments: [],
      checklists: [],
      storyPoints: 3,
      subtasks: [],
      dependencies: [],
      recurring: false
    },
    {
      id: "t-4",
      projectId: "p-1",
      sprintId: "s-2",
      title: "Configure Gemini query processing middleware",
      description: "Integrate Gemini models to enable automatic prioritization analysis, risk forecasts on sprints, meeting minutes transcription summaries, and chatbot responses.",
      assigneeId: "u-2",
      reporterId: "u-2",
      labels: ["AI", "Gemini"],
      priority: "high",
      status: "backlog",
      dueDate: "2026-08-20",
      attachments: [],
      checklists: [],
      storyPoints: 8,
      subtasks: [],
      dependencies: ["t-2"],
      recurring: false
    }
  ],
  wiki: [
    {
      id: "wk-1",
      projectId: "p-1",
      title: "Product Overview & Design Goals",
      content: "# Phoenix Workspace Architecture\n\nWelcome to the developer wiki! This workspace brings together core modules:\n1. **Task Planning**: Backlog, Kanban and sprint statistics.\n2. **Knowledge Hub**: Nested rich markdown pages with formatting and history checks.\n3. **Active Chat Channels**: Unified workspace rooms.\n\n## UI Styles\nWe use a curated palette consisting of:\n- **Gradients**: Blue to Green active highlights.\n- **Glass Cards**: translucent backgrounds with blurry backing.\n\nEnjoy editing!",
      parentId: null,
      versionHistory: [
        { version: 1, title: "Product Overview & Design Goals", content: "Initial project outline.", updatedBy: "u-1", updatedAt: "2026-08-02T10:15:30Z" },
        { version: 2, title: "Product Overview & Design Goals", content: "# Phoenix Workspace Architecture\n\nWelcome to the developer wiki! This workspace brings together core modules:\n1. **Task Planning**: Backlog, Kanban and sprint statistics.\n2. **Knowledge Hub**: Nested rich markdown pages with formatting and history checks.\n3. **Active Chat Channels**: Unified workspace rooms.\n\n## UI Styles\nWe use a curated palette consisting of:\n- **Gradients**: Blue to Green active highlights.\n- **Glass Cards**: translucent backgrounds with blurry backing.\n\nEnjoy editing!", updatedBy: "u-2", updatedAt: "2026-08-05T14:22:00Z" }
      ]
    },
    {
      id: "wk-2",
      projectId: "p-1",
      title: "API Integration Specifications",
      content: "# REST Endpoint Specifications\n\nAuthentication paths require standard JWT tokens. All requests must supply a valid Authorization header:\n\n```http\nGET /api/projects HTTP/1.1\nAuthorization: Bearer <jwt-token-here>\n```",
      parentId: "wk-1",
      versionHistory: [
        { version: 1, title: "API Integration Specifications", content: "# REST Endpoint Specifications", updatedBy: "u-3", updatedAt: "2026-08-06T18:10:00Z" }
      ]
    }
  ],
  meetings: [
    {
      id: "mt-1",
      projectId: "p-1",
      title: "Kickoff and Sprint Alignment",
      date: "2026-08-03T10:00:00Z",
      agenda: "Review design specifications, allocate development tasks, configure git branch standards, and set goals.",
      participants: ["u-1", "u-2", "u-3"],
      notes: "Elena is handling the dashboard frontend integration. David will implement backend controller paths. Sarah will oversee billing/milestones.",
      actionItems: ["Elena: Setup Vite shell structure (Completed)", "David: Establish db.json persistence schemas (Pending)"],
      history: "Alignment met successfully. Milestones verified."
    }
  ],
  timeLogs: [
    { id: "tl-1", taskId: "t-3", userId: "u-3", startTime: "2026-08-07T09:00:00Z", durationSeconds: 10800, description: "Structured React routing components and channels lists", date: "2026-08-07" },
    { id: "tl-2", taskId: "t-1", userId: "u-3", startTime: "2026-08-09T14:00:00Z", durationSeconds: 7200, description: "Coded initial index.css theme color parameters", date: "2026-08-09" }
  ],
  notifications: [
    { id: "n-1", userId: "u-3", type: "task_assigned", message: "David Chen assigned you 'Design core project dashboard layout'", read: false, timestamp: "2026-08-09T10:00:00Z" },
    { id: "n-2", userId: "u-2", type: "comment_added", message: "Elena Rostova commented on task t-3", read: true, timestamp: "2026-08-08T16:45:00Z" }
  ],
  messages: [
    { id: "msg-1", projectId: "p-1", channelId: "general", senderId: "u-1", content: "Welcome to Acme Tech Lab's DevFusion workspace! Let's build a winner. 🚀", replies: [], mentions: [], reactions: { "🎉": ["u-2", "u-3"] }, files: [], timestamp: "2026-08-01T09:00:00Z" },
    { id: "msg-2", projectId: "p-1", channelId: "general", senderId: "u-3", content: "Super excited! I am starting on the dashboard mockup interface and layout widgets today.", replies: [], mentions: [], reactions: { "👍": ["u-1"] }, files: [], timestamp: "2026-08-01T09:35:00Z" },
    { id: "msg-3", projectId: "p-1", channelId: "general", senderId: "u-2", content: "I've structured the workspace database files. Let me know if you need specific properties seeded.", replies: [], mentions: [], reactions: {}, files: [], timestamp: "2026-08-02T11:10:00Z" }
  ],
  activityLogs: [
    { id: "act-1", workspaceId: "ws-1", userId: "u-1", action: "Created workspace 'Acme Tech Lab'", timestamp: "2026-08-01T08:30:00Z" },
    { id: "act-2", workspaceId: "ws-1", userId: "u-1", action: "Invited David Chen and Elena Rostova to workspace", timestamp: "2026-08-01T08:45:00Z" }
  ],
  settings: {
    features: {
      enableAI: true,
      enableSlackSync: true,
      enableGantt: true
    }
  }
};

class DB {
  constructor() {
    this.load();
  }

  load() {
    try {
      if (fs.existsSync(DB_FILE)) {
        const fileContent = fs.readFileSync(DB_FILE, "utf-8");
        this.data = JSON.parse(fileContent);
      } else {
        this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
        this.save();
      }
    } catch (e) {
      console.error("Database reading error, resetting to seed defaults: ", e);
      this.data = JSON.parse(JSON.stringify(DEFAULT_DATA));
    }
  }

  save() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), "utf-8");
    } catch (e) {
      console.error("Failed to commit database write: ", e);
    }
  }

  // Generic helpers
  getCollection(name) {
    this.load();
    return this.data[name] || [];
  }

  setCollection(name, array) {
    this.data[name] = array;
    this.save();
  }

  findById(name, id) {
    return this.getCollection(name).find(item => item.id === id);
  }

  insert(name, doc) {
    const coll = this.getCollection(name);
    coll.push(doc);
    this.setCollection(name, coll);
    return doc;
  }

  update(name, id, updateObj) {
    let coll = this.getCollection(name);
    let updatedItem = null;
    coll = coll.map(item => {
      if (item.id === id) {
        updatedItem = { ...item, ...updateObj };
        return updatedItem;
      }
      return item;
    });
    this.setCollection(name, coll);
    return updatedItem;
  }

  delete(name, id) {
    let coll = this.getCollection(name);
    const beforeCount = coll.length;
    coll = coll.filter(item => item.id !== id);
    this.setCollection(name, coll);
    return coll.length < beforeCount;
  }
}

export const db = new DB();
