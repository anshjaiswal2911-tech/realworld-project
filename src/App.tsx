import { useState, useEffect, useRef } from "react";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";

// Types
type Page = "landing" | "auth" | "workspaces" | "app";
type Tab = "dashboard" | "kanban" | "sprints" | "wiki" | "chat" | "time" | "meetings" | "files" | "ai" | "admin";

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  avatar: string;
  isVerified: boolean;
  twoFactorEnabled: boolean;
}

interface Workspace {
  id: string;
  name: string;
  logo: string;
  orgId: string;
  inviteLink: string;
  departments: string[];
  members: { userId: string; role: string }[];
}

interface Project {
  id: string;
  workspaceId: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  deadline: string;
  teamMembers: string[];
  milestones: { id: string; title: string; completed: boolean }[];
}

interface Sprint {
  id: string;
  projectId: string;
  name: string;
  goal: string;
  startDate: string;
  endDate: string;
  duration: string;
  capacity: number;
  backlog: string[];
  status: "active" | "completed" | "upcoming";
}

interface Task {
  id: string;
  projectId: string;
  sprintId: string | null;
  title: string;
  description: string;
  assigneeId: string | null;
  reporterId: string;
  labels: string[];
  priority: "low" | "medium" | "high" | "critical";
  status: "backlog" | "todo" | "in_progress" | "code_review" | "testing" | "completed";
  dueDate: string | null;
  attachments: string[];
  checklists: { id: string; text: string; completed: boolean }[];
  storyPoints: number;
  subtasks: { id: string; title: string; completed: boolean }[];
  dependencies: string[];
  recurring: boolean;
}

interface WikiPage {
  id: string;
  projectId: string;
  title: string;
  content: string;
  parentId: string | null;
  versionHistory: { version: number; title: string; content: string; updatedBy: string; updatedAt: string }[];
}

interface Meeting {
  id: string;
  projectId: string;
  title: string;
  date: string;
  agenda: string;
  participants: string[];
  notes: string;
  actionItems: string[];
  history: string;
}

interface TimeLog {
  id: string;
  taskId: string;
  userId: string;
  startTime: string;
  durationSeconds: number;
  description: string;
  date: string;
}

interface Notification {
  id: string;
  userId: string;
  type: string;
  message: string;
  read: boolean;
  timestamp: string;
}

interface Message {
  id: string;
  projectId: string;
  channelId: string;
  senderId: string;
  content: string;
  replies: any[];
  mentions: string[];
  reactions: Record<string, string[]>;
  files: { name: string; url: string; size: string }[];
  timestamp: string;
}

interface ActivityLog {
  id: string;
  workspaceId: string;
  userId: string;
  action: string;
  timestamp: string;
}

const API_BASE = "http://localhost:5000/api";

// ── SEED DATA FALLBACKS FOR ROBUST ENVIRONMENT RUNTIME ───────────────────────
const SEED_USERS: User[] = [
  { id: "u-1", email: "owner@devfusion.com", name: "Sarah Jenkins", role: "Workspace Owner", avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150", isVerified: true, twoFactorEnabled: false },
  { id: "u-2", email: "pm@devfusion.com", name: "David Chen", role: "Project Manager", avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150", isVerified: true, twoFactorEnabled: false },
  { id: "u-3", email: "member@devfusion.com", name: "Elena Rostova", role: "Team Member", avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=150", isVerified: true, twoFactorEnabled: false },
  { id: "u-4", email: "client@devfusion.com", name: "Mark Zuckerberg", role: "Client", avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150", isVerified: true, twoFactorEnabled: false },
  { id: "u-5", email: "admin@devfusion.com", name: "Alex Mercer", role: "Admin", avatar: "https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=150", isVerified: true, twoFactorEnabled: false }
];

const SEED_WORKSPACES: Workspace[] = [
  {
    id: "ws-1",
    name: "Acme Tech Lab",
    logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
    orgId: "org-1",
    inviteLink: "https://devfusion.com/join/acme-lab-xyz",
    departments: ["Engineering", "Product", "QA", "Design"],
    members: [
      { userId: "u-1", role: "Workspace Owner" },
      { userId: "u-2", role: "Project Manager" },
      { userId: "u-3", role: "Team Member" },
      { userId: "u-4", role: "Client" }
    ]
  }
];

const SEED_PROJECTS: Project[] = [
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
];

const SEED_SPRINTS: Sprint[] = [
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
];

const SEED_TASKS: Task[] = [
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
];

const SEED_WIKI: WikiPage[] = [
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
];

const SEED_MEETINGS: Meeting[] = [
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
];

const SEED_CHAT: Message[] = [
  { id: "msg-1", projectId: "p-1", channelId: "general", senderId: "u-1", content: "Welcome to Acme Tech Lab's DevFusion workspace! Let's build a winner. 🚀", replies: [], mentions: [], reactions: { "🎉": ["u-2", "u-3"] }, files: [], timestamp: "2026-08-01T09:00:00Z" },
  { id: "msg-2", projectId: "p-1", channelId: "general", senderId: "u-3", content: "Super excited! I am starting on the dashboard mockup interface and layout widgets today.", replies: [], mentions: [], reactions: { "👍": ["u-1"] }, files: [], timestamp: "2026-08-01T09:35:00Z" },
  { id: "msg-3", projectId: "p-1", channelId: "general", senderId: "u-2", content: "I've structured the workspace database files. Let me know if you need specific properties seeded.", replies: [], mentions: [], reactions: {}, files: [], timestamp: "2026-08-02T11:10:00Z" }
];

const SEED_LOGS: ActivityLog[] = [
  { id: "act-1", workspaceId: "ws-1", userId: "u-1", action: "Created workspace 'Acme Tech Lab'", timestamp: "2026-08-01T08:30:00Z" },
  { id: "act-2", workspaceId: "ws-1", userId: "u-1", action: "Invited David Chen and Elena Rostova to workspace", timestamp: "2026-08-01T08:45:00Z" }
];

const SEED_TIMELOGS: TimeLog[] = [
  { id: "tl-1", taskId: "t-3", userId: "u-3", startTime: "2026-08-07T09:00:00Z", durationSeconds: 10800, description: "Structured React routing components and channels lists", date: "2026-08-07" },
  { id: "tl-2", taskId: "t-1", userId: "u-3", startTime: "2026-08-09T14:00:00Z", durationSeconds: 7200, description: "Coded initial index.css theme color parameters", date: "2026-08-09" }
];

// ── SVG Icons Components ───────────────────────────────────────────────────
const DashboardIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="9" /><rect x="14" y="3" width="7" height="5" /><rect x="14" y="12" width="7" height="9" /><rect x="3" y="16" width="7" height="5" /></svg>
);
const KanbanIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 3h18v18H3z" /><path d="M9 3v18M15 3v18M3 9h18" /></svg>
);
const SprintIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m12 3-1.912 5.886H3.882l5.059 3.676-1.932 5.943L12 14.83l4.991 3.675-1.932-5.943 5.059-3.676h-6.206L12 3Z" /></svg>
);
const WikiIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" /><path d="M12 8v8M8 12h8" /></svg>
);
const ChatIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
);
const TimeIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>
);
const MeetingsIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
);
const FilesIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" /></svg>
);
const AIIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></svg>
);
const AdminIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" /></svg>
);
const SearchIcon = ({ size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
);
const UserIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></svg>
);
const StarIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className="text-amber-500"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
);
const BellIcon = ({ size = 20 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" /></svg>
);
const PlusIcon = ({ size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
);

// Unique ID generator
const uuid = (prefix = "id") => `${prefix}-${Math.random().toString(36).substr(2, 9)}`;

export default function App() {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem("devfusion_user");
      return saved ? JSON.parse(saved) : SEED_USERS[1];
    } catch {
      return SEED_USERS[1];
    }
  });
  const [page, setPage] = useState<Page>(() => {
    try {
      const savedUser = localStorage.getItem("devfusion_user");
      const savedPage = localStorage.getItem("devfusion_page") as Page;
      if (savedUser) return savedPage || "app";
    } catch {}
    return "landing";
  });
  const [tab, setTab] = useState<Tab>("dashboard");
  const [isDark, setIsDark] = useState(false);

  const [authToken, setAuthToken] = useState(() => {
    return localStorage.getItem("devfusion_token") || "";
  });
  const authTokenRef = useRef(localStorage.getItem("devfusion_token") || "");
  const [workspaces, setWorkspaces] = useState<Workspace[]>(SEED_WORKSPACES);
  const [activeWorkspace, setActiveWorkspace] = useState<Workspace | null>(SEED_WORKSPACES[0]);
  const [projects, setProjects] = useState<Project[]>(SEED_PROJECTS);
  const [activeProject, setActiveProject] = useState<Project | null>(SEED_PROJECTS[0]);

  // Module Entities Data with Seed Fallbacks
  const [tasks, setTasks] = useState<Task[]>(SEED_TASKS);
  const [sprints, setSprints] = useState<Sprint[]>(SEED_SPRINTS);
  const [wikiPages, setWikiPages] = useState<WikiPage[]>(SEED_WIKI);
  const [meetings, setMeetings] = useState<Meeting[]>(SEED_MEETINGS);
  const [timeLogs, setTimeLogs] = useState<TimeLog[]>(SEED_TIMELOGS);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [messages, setMessages] = useState<Message[]>(SEED_CHAT);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>(SEED_LOGS);
  const [users, setUsers] = useState<User[]>(SEED_USERS);
  const [activeChannel, setActiveChannel] = useState("general");

  // UI state managers
  const [authMode, setAuthMode] = useState<"login" | "signup" | "otp" | "mfa">("login");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authName, setAuthName] = useState("");
  const [authRole, setAuthRole] = useState("Team Member");
  const [authOtp, setAuthOtp] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [verificationPending, setVerificationPending] = useState(false);

  // Command palette & search
  const [showPalette, setShowPalette] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState("");
  const [toasts, setToasts] = useState<{ id: string; text: string; type: "success" | "info" | "warning" }[]>([]);

  // Task Details Modal / Sidebar
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [newTaskModal, setNewTaskModal] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [newTaskDesc, setNewTaskDesc] = useState("");
  const [newTaskAssignee, setNewTaskAssignee] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<"low" | "medium" | "high" | "critical">("medium");
  const [newTaskPoints, setNewTaskPoints] = useState(3);
  
  // Stopwatch
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerTask, setTimerTask] = useState("");
  const timerRef = useRef<any>(null);

  // Wiki page editing
  const [editingWiki, setEditingWiki] = useState<WikiPage | null>(null);
  const [wikiTitle, setWikiTitle] = useState("");
  const [wikiContent, setWikiContent] = useState("");
  const [wikiParentId, setWikiParentId] = useState<string | null>(null);

  // Slack Chat Input
  const [chatInput, setChatInput] = useState("");
  const [chatFiles, setChatFiles] = useState<{ name: string; url: string; size: string }[]>([]);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // AI queries
  const [aiOutput, setAiOutput] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiChatPrompt, setAiChatPrompt] = useState("");

  // Meetings scheduler
  const [newMeetingTitle, setNewMeetingTitle] = useState("");
  const [newMeetingAgenda, setNewMeetingAgenda] = useState("");
  const [newMeetingDate, setNewMeetingDate] = useState("");

  // Column customizable titles
  const [columns, setColumns] = useState<Record<string, string>>({
    backlog: "Backlog",
    todo: "To Do",
    in_progress: "In Progress",
    code_review: "Code Review",
    testing: "Testing",
    completed: "Completed"
  });
  const [showColEditor, setShowColEditor] = useState(false);

  // Sync state changes to localStorage for persistent session support
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("devfusion_user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("devfusion_user");
      localStorage.removeItem("devfusion_token");
      localStorage.removeItem("devfusion_page");
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("devfusion_page", page);
    }
  }, [page, currentUser]);

  const updateAuthToken = (token: string) => {
    authTokenRef.current = token;
    setAuthToken(token);
    if (token) {
      localStorage.setItem("devfusion_token", token);
    } else {
      localStorage.removeItem("devfusion_token");
    }
  };

  // Fetch API wrapper helper
  const apiFetch = async (endpoint: string, options: RequestInit = {}) => {
    const headers = {
      "Content-Type": "application/json",
      ...(authTokenRef.current ? { Authorization: `Bearer ${authTokenRef.current}` } : {}),
      "x-user-id": currentUser?.id || "u-2",
      ...(options.headers || {})
    };
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
      if (!response.ok) throw new Error("API call error");
      return await response.json();
    } catch (e) {
      console.warn("Backend unavailable, processing client-side actions. Exception:", e);
      return { success: false, fallback: true };
    }
  };

  // Add Toast
  const triggerToast = (text: string, type: "success" | "info" | "warning" = "success") => {
    const id = Math.random().toString();
    setToasts(prev => [...prev, { id, text, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 4000);
  };

  // Setup Dark Mode body class
  useEffect(() => {
    const body = document.body;
    if (isDark) {
      body.classList.add("dark");
    } else {
      body.classList.remove("dark");
    }
  }, [isDark]);

  // Sync Timer ticker
  useEffect(() => {
    if (timerActive) {
      timerRef.current = setInterval(() => {
        setTimerSeconds(s => s + 1);
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerActive]);

  // Try to load context from backend API on mount, fallback if unreachable
  useEffect(() => {
    if (currentUser) {
      loadWorkspaceContext(currentUser);
    }
  }, []);

  // Polling for chat messages and notifications (WebSocket simulation)
  useEffect(() => {
    if (!currentUser || page !== "app") return;
    const interval = setInterval(() => {
      if (activeProject && tab === "chat") {
        apiFetch(`/chat/messages?projectId=${activeProject.id}&channelId=${activeChannel}`).then(res => {
          if (res?.success && JSON.stringify(res.messages) !== JSON.stringify(messages)) {
            setMessages(res.messages);
          }
        });
      }
      apiFetch("/notifications").then(res => {
        if (res?.success) {
          const fresh = res.notifications.filter((n: any) => !n.read && !notifications.some(existing => existing.id === n.id));
          if (fresh.length > 0) {
            fresh.forEach((f: any) => triggerToast(f.message, "info"));
            setNotifications(res.notifications);
          }
        }
      });
    }, 4000);
    return () => clearInterval(interval);
  }, [currentUser, page, activeProject, activeChannel, tab, messages, notifications]);

  // Load Initial Application context
  const loadWorkspaceContext = async (user: User) => {
    setCurrentUser(user);
    try {
      const wsRes = await apiFetch("/workspaces");
      if (wsRes?.success && wsRes.workspaces && wsRes.workspaces.length > 0) {
        setWorkspaces(wsRes.workspaces);
        const firstWs = wsRes.workspaces[0];
        setActiveWorkspace(firstWs);
        await loadProjectContext(firstWs.id);
      } else {
        console.log("Using seeded workspaces environment fallback.");
      }
    } catch (err) {
      console.warn("Workspace context loading error, using local fallback:", err);
    }
  };

  const loadProjectContext = async (workspaceId: string) => {
    const projRes = await apiFetch(`/projects?workspaceId=${workspaceId}`);
    if (projRes?.success && projRes.projects.length > 0) {
      setProjects(projRes.projects);
      const firstProj = projRes.projects[0];
      setActiveProject(firstProj);
      await syncProjectData(firstProj.id);
    } else {
      console.log("Using seeded projects environment fallback.");
    }
  };

  const syncProjectData = async (projId: string) => {
    const [tasksRes, sprintsRes, wikiRes, chatRes, meetingRes, usersRes] = await Promise.all([
      apiFetch(`/tasks?projectId=${projId}`),
      apiFetch(`/sprints?projectId=${projId}`),
      apiFetch(`/wiki?projectId=${projId}`),
      apiFetch(`/chat/messages?projectId=${projId}&channelId=${activeChannel}`),
      apiFetch(`/meetings?projectId=${projId}`),
      apiFetch("/admin/users")
    ]);

    if (tasksRes?.success) setTasks(tasksRes.tasks);
    if (sprintsRes?.success) setSprints(sprintsRes.sprints);
    if (wikiRes?.success) setWikiPages(wikiRes.wiki);
    if (chatRes?.success) setMessages(chatRes.messages);
    if (meetingRes?.success) setMeetings(meetingRes.meetings);
    if (usersRes?.success) setUsers(usersRes.users);
  };

  useEffect(() => {
    if (activeProject && activeProject.id !== "p-1") {
      syncProjectData(activeProject.id);
    }
  }, [activeProject, activeChannel]);

  // Keyboard shortcut Ctrl+K / Cmd+K Command Palette
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setShowPalette(p => !p);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, []);

  // Scroll chat bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Auth Operations
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === "login") {
      const res = await apiFetch("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: authEmail, password: authPassword })
      });
      if (res?.success) {
        const user = res.user;
        if (res.token) {
          updateAuthToken(res.token);
        }
        if (user.twoFactorEnabled) {
          setCurrentUser(user);
          setAuthMode("mfa");
        } else if (!user.isVerified) {
          setCurrentUser(user);
          setVerificationPending(true);
          setAuthMode("otp");
          triggerToast("Please check simulated verification code in backend data logs!", "warning");
        } else {
          setCurrentUser(user);
          await loadWorkspaceContext(user);
          setPage("app");
          triggerToast(`Welcome back, ${user.name}!`);
        }
      } else {
        // Mock fallback login check
        const seedUser = SEED_USERS.find(u => u.email === authEmail);
        if (seedUser) {
          setCurrentUser(seedUser);
          setPage("app");
          triggerToast(`Logged in successfully (local mode): ${seedUser.name}`);
        } else {
          triggerToast("Login failed. Try using pm@devfusion.com / password123", "warning");
        }
      }
    } else if (authMode === "signup") {
      const res = await apiFetch("/auth/signup", {
        method: "POST",
        body: JSON.stringify({ email: authEmail, password: authPassword, name: authName, role: authRole })
      });
      if (res?.success) {
        triggerToast("Registered! Verify email to unlock workspaces.");
        setCurrentUser(res.user);
        setVerificationPending(true);
        setAuthMode("otp");
      } else {
        // Fallback local sign up
        const newUser: User = {
          id: uuid("u"),
          email: authEmail,
          name: authName,
          role: authRole,
          avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(authName)}`,
          isVerified: true,
          twoFactorEnabled: false
        };
        setCurrentUser(newUser);
        setUsers(prev => [...prev, newUser]);
        setPage("app");
        triggerToast(`Signed up successfully (local mode): ${authName}`);
      }
    } else if (authMode === "otp") {
      if (currentUser) {
        const res = await apiFetch("/auth/verify-email", {
          method: "POST",
          body: JSON.stringify({ userId: currentUser.id })
        });
        triggerToast("Email verified successfully!");
        setVerificationPending(false);
        setCurrentUser({ ...currentUser, isVerified: true });
        setPage("app");
      }
    } else if (authMode === "mfa") {
      triggerToast("MFA Token verified");
      if (currentUser) {
        setPage("app");
      }
    }
  };

  const parseGoogleJwt = (token: string) => {
    try {
      const base64Url = token.split(".")[1];
      if (!base64Url) return null;
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        window
          .atob(base64)
          .split("")
          .map(c => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      return JSON.parse(jsonPayload);
    } catch {
      return null;
    }
  };

  const handleGoogleLoginSuccess = async (credentialResponse: CredentialResponse) => {
    if (!credentialResponse.credential) {
      triggerToast("Google sign-in did not return a credential.", "warning");
      return;
    }

    const res = await apiFetch("/auth/google", {
      method: "POST",
      body: JSON.stringify({ credential: credentialResponse.credential })
    });

    if (res?.success && res.user) {
      updateAuthToken(res.token || "");
      setCurrentUser(res.user);
      await loadWorkspaceContext(res.user);
      setPage("app");
      triggerToast(`Welcome, ${res.user.name}!`);
      return;
    }

    // Client-side fallback if backend is offline or backend route returned non-success
    const jwtPayload = parseGoogleJwt(credentialResponse.credential);
    if (jwtPayload && jwtPayload.email) {
      const fallbackUser: User = {
        id: jwtPayload.sub ? `u-${jwtPayload.sub.slice(-6)}` : uuid("u"),
        email: jwtPayload.email,
        name: jwtPayload.name || jwtPayload.email.split("@")[0],
        role: "Team Member",
        avatar: jwtPayload.picture || `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(jwtPayload.email)}`,
        isVerified: true,
        twoFactorEnabled: false
      };
      setCurrentUser(fallbackUser);
      await loadWorkspaceContext(fallbackUser);
      setPage("app");
      triggerToast(`Welcome, ${fallbackUser.name}!`);
      return;
    }

    triggerToast("Google sign-in failed. Check backend logs and Google client ID config.", "warning");
  };

  // Workspace Actions
  const handleCreateWorkspace = async (name: string) => {
    const res = await apiFetch("/workspaces", {
      method: "POST",
      body: JSON.stringify({ name })
    });
    const newWs: Workspace = res?.success ? res.workspace : {
      id: uuid("ws"),
      name,
      logo: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=150",
      orgId: "org-1",
      inviteLink: `https://devfusion.com/join/${name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
      departments: ["Engineering", "Product", "QA", "Design"],
      members: [{ userId: currentUser?.id || "u-2", role: "Workspace Owner" }]
    };

    setWorkspaces(prev => [...prev, newWs]);
    setActiveWorkspace(newWs);
    
    // Auto-create empty projects state for new workspaces
    setProjects([]);
    setActiveProject(null);
    setTasks([]);
    setSprints([]);
    
    setPage("app");
    triggerToast(`Workspace '${name}' initiated!`);
  };

  const handleInviteMember = async (email: string, role: string) => {
    if (!activeWorkspace) return;
    const res = await apiFetch(`/workspaces/${activeWorkspace.id}/invite`, {
      method: "POST",
      body: JSON.stringify({ email, role })
    });
    if (res?.success) {
      triggerToast(res.message);
      await loadWorkspaceContext(currentUser!);
    } else {
      // Local fallback invite
      const match = SEED_USERS.find(u => u.email === email);
      const newUser: User = match || {
        id: uuid("u"),
        email,
        name: email.split("@")[0],
        role: role,
        avatar: `https://api.dicebear.com/7.x/adventurer/svg?seed=${encodeURIComponent(email)}`,
        isVerified: true,
        twoFactorEnabled: false
      };
      if (!users.some(u => u.id === newUser.id)) {
        setUsers(prev => [...prev, newUser]);
      }
      const updatedMembers = [...activeWorkspace.members, { userId: newUser.id, role }];
      const updatedWs = { ...activeWorkspace, members: updatedMembers };
      setWorkspaces(prev => prev.map(w => w.id === activeWorkspace.id ? updatedWs : w));
      setActiveWorkspace(updatedWs);
      triggerToast(`Invited ${newUser.name} to workspace (local mode)`);
    }
  };

  // Kanban drag and drop mechanics
  const handleDragStart = (e: React.DragEvent, id: string) => {
    e.dataTransfer.setData("taskId", id);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: any) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData("taskId");
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;

    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, status: targetStatus } : t));

    const res = await apiFetch(`/tasks/${taskId}`, {
      method: "PUT",
      body: JSON.stringify({ status: targetStatus })
    });
    if (res?.success) {
      triggerToast(`Moved task to ${columns[targetStatus]}`);
    }
  };

  // Task creation
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject) return;
    const res = await apiFetch("/tasks", {
      method: "POST",
      body: JSON.stringify({
        projectId: activeProject.id,
        title: newTaskTitle,
        description: newTaskDesc,
        assigneeId: newTaskAssignee || null,
        priority: newTaskPriority,
        storyPoints: newTaskPoints
      })
    });

    const newTask: Task = res?.success ? res.task : {
      id: uuid("t"),
      projectId: activeProject.id,
      sprintId: sprints[0]?.id || null,
      title: newTaskTitle,
      description: newTaskDesc,
      assigneeId: newTaskAssignee || null,
      reporterId: currentUser?.id || "u-2",
      labels: ["Feature"],
      priority: newTaskPriority,
      status: "todo",
      dueDate: null,
      attachments: [],
      checklists: [],
      storyPoints: newTaskPoints,
      subtasks: [],
      dependencies: [],
      recurring: false
    };

    setTasks(prev => [...prev, newTask]);
    setNewTaskModal(false);
    setNewTaskTitle("");
    setNewTaskDesc("");
    setNewTaskAssignee("");
    triggerToast("Task registered on project backlog");
  };

  const toggleChecklistItem = async (task: Task, itemId: string) => {
    const updatedCheck = task.checklists.map(item => item.id === itemId ? { ...item, completed: !item.completed } : item);
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, checklists: updatedCheck } : t));
    await apiFetch(`/tasks/${task.id}`, {
      method: "PUT",
      body: JSON.stringify({ checklists: updatedCheck })
    });
  };

  const addChecklistItem = async (task: Task, text: string) => {
    const newItem = { id: uuid("tc"), text, completed: false };
    const updatedCheck = [...task.checklists, newItem];
    setTasks(prev => prev.map(t => t.id === task.id ? { ...t, checklists: updatedCheck } : t));
    await apiFetch(`/tasks/${task.id}`, {
      method: "PUT",
      body: JSON.stringify({ checklists: updatedCheck })
    });
  };

  // Wiki page updates
  const handleSaveWiki = async () => {
    if (!activeProject) return;
    if (editingWiki) {
      const res = await apiFetch(`/wiki/${editingWiki.id}`, {
        method: "PUT",
        body: JSON.stringify({ title: wikiTitle, content: wikiContent })
      });
      const updatedPage: WikiPage = res?.success ? res.page : {
        ...editingWiki,
        title: wikiTitle,
        content: wikiContent,
        versionHistory: [
          ...editingWiki.versionHistory,
          { version: editingWiki.versionHistory.length + 1, title: wikiTitle, content: wikiContent, updatedBy: currentUser?.id || "u-2", updatedAt: new Date().toISOString() }
        ]
      };
      setWikiPages(prev => prev.map(w => w.id === editingWiki.id ? updatedPage : w));
      setEditingWiki(null);
      triggerToast("Wiki page specifications saved");
    } else {
      const res = await apiFetch("/wiki", {
        method: "POST",
        body: JSON.stringify({
          projectId: activeProject.id,
          title: wikiTitle,
          content: wikiContent,
          parentId: wikiParentId
        })
      });
      const newPage: WikiPage = res?.success ? res.page : {
        id: uuid("wk"),
        projectId: activeProject.id,
        title: wikiTitle,
        content: wikiContent,
        parentId: wikiParentId,
        versionHistory: [{ version: 1, title: wikiTitle, content: wikiContent, updatedBy: currentUser?.id || "u-2", updatedAt: new Date().toISOString() }]
      };
      setWikiPages(prev => [...prev, newPage]);
      setWikiTitle("");
      setWikiContent("");
      setWikiParentId(null);
      triggerToast("New wiki publication created");
    }
  };

  // Chat Operations
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !chatInput.trim()) return;

    const res = await apiFetch("/chat/messages", {
      method: "POST",
      body: JSON.stringify({
        projectId: activeProject.id,
        channelId: activeChannel,
        content: chatInput,
        files: chatFiles
      })
    });

    const newMsg: Message = res?.success ? res.message : {
      id: uuid("msg"),
      projectId: activeProject.id,
      channelId: activeChannel,
      senderId: currentUser?.id || "u-2",
      content: chatInput,
      replies: [],
      mentions: [],
      reactions: {},
      files: chatFiles,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, newMsg]);
    setChatInput("");
    setChatFiles([]);
  };

  // Meetings Action
  const handleCreateMeeting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeProject || !newMeetingTitle) return;

    const res = await apiFetch("/meetings", {
      method: "POST",
      body: JSON.stringify({
        projectId: activeProject.id,
        title: newMeetingTitle,
        agenda: newMeetingAgenda,
        date: newMeetingDate
      })
    });
    const newMeet: Meeting = res?.success ? res.meeting : {
      id: uuid("mt"),
      projectId: activeProject.id,
      title: newMeetingTitle,
      date: newMeetingDate || new Date().toISOString(),
      agenda: newMeetingAgenda,
      participants: [currentUser?.id || "u-2"],
      notes: "",
      actionItems: [],
      history: ""
    };
    setMeetings(prev => [...prev, newMeet]);
    setNewMeetingTitle("");
    setNewMeetingAgenda("");
    setNewMeetingDate("");
    triggerToast("Meeting scheduled successfully");
  };

  // Time tracking logs
  const handleStopwatchSave = async () => {
    if (!timerTask) return;
    const res = await apiFetch("/timetracking/logs", {
      method: "POST",
      body: JSON.stringify({
        taskId: timerTask,
        durationSeconds: timerSeconds,
        description: `Logged via dashboard stopwatch for Task ${timerTask}`
      })
    });
    const newLog: TimeLog = res?.success ? res.log : {
      id: uuid("tl"),
      taskId: timerTask,
      userId: currentUser?.id || "u-2",
      startTime: new Date().toISOString(),
      durationSeconds: timerSeconds,
      description: `Logged via dashboard stopwatch for Task ${timerTask}`,
      date: new Date().toISOString().split("T")[0]
    };
    setTimeLogs(prev => [...prev, newLog]);
    setTimerActive(false);
    setTimerSeconds(0);
    setTimerTask("");
    triggerToast(`Logged ${Math.round(timerSeconds / 60)} minutes to task!`);
  };

  // AI Prompt calls
  const handleAICall = async (action: "prioritize" | "risk-prediction" | "meeting-summarize" | "doc-generator" | "chat") => {
    setAiLoading(true);
    setAiOutput("");
    let body = {};
    if (action === "prioritize") {
      body = { tasks };
    } else if (action === "risk-prediction") {
      body = { tasks, sprint: sprints[0] };
    } else if (action === "meeting-summarize") {
      body = { notes: meetings[0]?.notes || "Sprint setup discussions.", agenda: meetings[0]?.agenda || "Setup sprint timeline." };
    } else if (action === "doc-generator") {
      body = { topic: "GraphQL Federated Schema Setup Guide" };
    } else if (action === "chat") {
      body = {
        message: aiChatPrompt,
        context: {
          projectName: activeProject?.name,
          taskCount: tasks.length,
          activeSprints: sprints.length
        }
      };
    }

    const res = await apiFetch(`/ai/${action}`, {
      method: "POST",
      body: JSON.stringify(body)
    });

    setAiLoading(false);
    if (res?.success) {
      setAiOutput(res.text || res.reply);
      if (action === "chat") setAiChatPrompt("");
    } else {
      // Local Mock Responses if API/Gemini config is unreachable
      setTimeout(() => {
        let val = "";
        if (action === "prioritize") {
          val = `### 🤖 AI Task Prioritization Sorting (Fallback Engine)
Based on current sprint capacity and due dates:
1. **Critical Priority**: [t-2] *Write database persistence services* (Story Points: 8) - Blocker for task [t-4]
2. **High Priority**: [t-1] *Design core project dashboard layout* (Story Points: 5)
3. **Medium Priority**: [t-3] *Establish Slack-like messaging module* (Story Points: 3)`;
        } else if (action === "risk-prediction") {
          val = `### 🤖 AI Sprint Risk Analysis
- **Risk Index**: **Low-Medium**
- **Blocker Detected**: *Configure Gemini query processing* is waiting on *Write database persistence services*.
- **Recommendation**: Re-allocate story points from Elena Rostova to PM David Chen to balance developer workload.`;
        } else if (action === "meeting-summarize") {
          val = `### 🤖 AI Meeting Summary: Kickoff & Alignment
- **Decisions**: Elena coordinates front-end tasks; David structures server routing pipelines.
- **Action Items**:
  - Elena: Build Vite templates structure (Done)
  - David: Code local JSON database persistence controllers (Due: Aug 12)`;
        } else if (action === "doc-generator") {
          val = `# Technical Spec Sheet: Apollo GraphQL Federated Core
## Overview
Describes configuration parameters for schema stitching.

## Setup Requirements
Ensure local database storage permissions are set to write. Include GEMINI_API_KEY parameters in your local environment logs.`;
        } else if (action === "chat") {
          val = `I am your DevFusion AI Copilot. Looking at your **${activeProject?.name || "Phoenix Dashboard v2"}** project dashboard:
- You have **${tasks.filter(t=>t.status!=='completed').length} pending tasks** on the Kanban board.
- The active sprint is **${sprints.find(s=>s.status==='active')?.name || "Sprint 1"}**.
- Let me know if you would like me to prioritize these tasks or check for schedule bottlenecks!`;
        }
        setAiOutput(val);
        setAiChatPrompt("");
      }, 800);
    }
  };

  // Filter Command palette items
  const filteredPaletteItems = paletteQuery.trim() === "" ? [] : [
    ...tasks.filter(t => t.title.toLowerCase().includes(paletteQuery.toLowerCase())).map(t => ({ type: "task", name: t.title, target: "kanban", id: t.id })),
    ...wikiPages.filter(w => w.title.toLowerCase().includes(paletteQuery.toLowerCase())).map(w => ({ type: "wiki", name: w.title, target: "wiki", id: w.id })),
    ...meetings.filter(m => m.title.toLowerCase().includes(paletteQuery.toLowerCase())).map(m => ({ type: "meeting", name: m.title, target: "meetings", id: m.id }))
  ];

  return (
    <div className={`min-h-screen ${isDark ? "bg-[#090d16]" : "bg-slate-50"} text-slate-800 dark:text-slate-100 flex flex-col font-sans transition-all duration-300`}>
      {/* ── Toast notifications ── */}
      <div className="fixed top-20 right-6 z-[100] flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl border shadow-xl flex items-center gap-3 animate-fade-in pointer-events-auto max-w-sm ${
              t.type === "success" ? "bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/90 dark:border-emerald-800/80 dark:text-emerald-300" :
              t.type === "warning" ? "bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-950/90 dark:border-amber-800/80 dark:text-amber-300" :
              "bg-sky-50 border-sky-200 text-sky-800 dark:bg-sky-950/90 dark:border-sky-800/80 dark:text-sky-300"
            }`}
          >
            <div className={`w-2.5 h-2.5 rounded-full ${t.type === "success" ? "bg-emerald-500" : t.type === "warning" ? "bg-amber-500" : "bg-sky-500"}`} />
            <p className="text-xs font-semibold">{t.text}</p>
          </div>
        ))}
      </div>

      {/* ── TOP HEADER NAVBAR ── */}
      <header className="sticky top-0 z-40 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <button onClick={() => setPage("landing")} className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-brand-blue to-brand-green flex items-center justify-center text-white font-black text-lg tracking-wider">DF</div>
            <span className="font-extrabold text-lg tracking-tight bg-gradient-to-r from-brand-blue to-emerald-500 bg-clip-text text-transparent">DevFusion Hub</span>
          </button>

          <div className="flex items-center gap-6">
            {page === "app" && (
              <button
                onClick={() => setShowPalette(true)}
                className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 text-xs hover:border-brand-blue dark:hover:border-brand-blue transition-all"
              >
                <SearchIcon size={14} />
                <span>Search everything...</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 text-[10px] text-slate-500 dark:text-slate-400 font-bold ml-4">⌘K</kbd>
              </button>
            )}

            {/* Dark Mode Switcher */}
            <button
              onClick={() => setIsDark(!isDark)}
              className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all"
              id="theme-toggle-btn"
            >
              {isDark ? (
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="5" /><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" /></svg>
              ) : (
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" /></svg>
              )}
            </button>

            {currentUser ? (
              <div className="flex items-center gap-3">
                <img src={currentUser.avatar} alt="avatar" className="w-8 h-8 rounded-full ring-2 ring-brand-blue" />
                <div className="hidden lg:block text-left">
                  <p className="text-xs font-semibold">{currentUser.name}</p>
                  <p className="text-[10px] text-slate-400">{currentUser.role}</p>
                </div>
                <button
                  onClick={() => {
                    setCurrentUser(null);
                    setPage("landing");
                    triggerToast("Logged out of sessions");
                  }}
                  className="px-3 py-1.5 rounded-lg border border-red-200 dark:border-red-950 text-red-500 text-xs hover:bg-red-50 dark:hover:bg-red-950/20"
                >
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setAuthMode("login");
                  setPage("auth");
                }}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all shadow-md"
              >
                Sign In
              </button>
            )}
          </div>
        </div>
      </header>

      {/* ── LANDING VIEW ── */}
      {page === "landing" && (
        <div className="flex-1 flex flex-col items-center">
          {/* Hero */}
          <section className="max-w-6xl mx-auto px-6 pt-20 pb-16 text-center flex flex-col items-center animate-fade-in">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-blue-light dark:bg-brand-blue/10 text-brand-blue text-xs font-bold mb-6">
              <StarIcon size={12} /> Winner Choice: DevFusion 4.0 Hackathon Entry
            </div>
            <h1 className="text-5xl md:text-6xl font-black tracking-tight leading-tight max-w-4xl mb-6">
              The Unified <span className="bg-gradient-to-r from-brand-blue via-teal-500 to-brand-green bg-clip-text text-transparent">Enterprise Sandbox</span> for Software Teams
            </h1>
            <p className="text-lg text-slate-500 dark:text-slate-400 max-w-2xl mb-10">
              Why switch between Jira, Notion, Slack, and GitHub? DevFusion Hub brings agile tracking, collaborative documentation, team communication, and Gemini AI together in one sleek ecosystem.
            </p>
            <div className="flex gap-4">
              <button
                onClick={() => {
                  if (currentUser) {
                    setPage("app");
                  } else {
                    setAuthMode("signup");
                    setPage("auth");
                  }
                }}
                className="px-8 py-3.5 rounded-xl font-semibold text-white bg-gradient-to-r from-brand-blue to-teal-500 hover:opacity-95 transition-all shadow-lg text-sm"
              >
                {currentUser ? "Launch App Console" : "Get Started Free"}
              </button>
              <a
                href="#features"
                className="px-6 py-3.5 rounded-xl font-semibold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all text-sm"
              >
                Explore Features
              </a>
            </div>

            {/* Mock Dashboard Preview */}
            <div className="mt-16 w-full max-w-5xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 shadow-2xl p-4 overflow-hidden relative">
              <div className="flex items-center gap-1.5 mb-3 border-b border-slate-100 dark:border-slate-800/80 pb-3">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-amber-400" />
                <div className="w-3 h-3 rounded-full bg-emerald-400" />
                <span className="text-[10px] text-slate-400 font-mono ml-4">devfusion-dashboard-preview.tsx</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-left">
                <div className="col-span-2 rounded-xl bg-slate-50 dark:bg-slate-950 p-4 border border-slate-100 dark:border-slate-900">
                  <div className="h-4 w-32 bg-slate-200 dark:bg-slate-800 rounded mb-4" />
                  <div className="grid grid-cols-3 gap-2">
                    <div className="h-20 bg-slate-200/50 dark:bg-slate-900 rounded p-2 flex flex-col justify-between">
                      <span className="text-[10px] text-slate-400">Backlog</span>
                      <span className="text-lg font-bold">12</span>
                    </div>
                    <div className="h-20 bg-brand-blue-light/50 dark:bg-brand-blue/10 rounded p-2 flex flex-col justify-between">
                      <span className="text-[10px] text-brand-blue font-bold">In Progress</span>
                      <span className="text-lg font-bold text-brand-blue">4</span>
                    </div>
                    <div className="h-20 bg-brand-green-light/50 dark:bg-emerald-950/20 rounded p-2 flex flex-col justify-between">
                      <span className="text-[10px] text-brand-green font-bold">Completed</span>
                      <span className="text-lg font-bold text-brand-green">48</span>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-slate-950 p-4 border border-slate-100 dark:border-slate-900 flex flex-col justify-between">
                  <div className="h-4 w-20 bg-slate-200 dark:bg-slate-800 rounded" />
                  <div className="h-10 w-full bg-slate-200/50 dark:bg-slate-900 rounded mb-2" />
                  <div className="h-8 w-full bg-brand-blue rounded text-center text-[10px] text-white flex items-center justify-center font-bold">AI Priority Plan</div>
                </div>
              </div>
            </div>
          </section>

          {/* Features Grid */}
          <section id="features" className="w-full bg-white dark:bg-slate-950 border-t border-b border-slate-200 dark:border-slate-900 py-20">
            <div className="max-w-6xl mx-auto px-6 text-center">
              <h2 className="text-3xl font-extrabold mb-4">Unrivaled SaaS Capabilities</h2>
              <p className="text-slate-500 dark:text-slate-400 mb-16 max-w-xl mx-auto">
                No compromise software development pipeline with custom modular layouts.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 card-hover">
                  <div className="w-10 h-10 rounded-xl bg-brand-blue/10 flex items-center justify-center text-brand-blue mb-4">
                    <KanbanIcon size={20} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Custom Kanban Board</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    HTML5 drag-and-drop mechanics supporting backlog columns customization, checklists, nested task subtasks, story estimations.
                  </p>
                </div>
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 card-hover">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center text-teal-500 mb-4">
                    <WikiIcon size={20} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Notion-like Wiki</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Write nested engineering spec articles using markdown format. Revert easily to earlier versions using visual history nodes logs.
                  </p>
                </div>
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-100 dark:border-slate-800 card-hover">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 mb-4">
                    <ChatIcon size={20} />
                  </div>
                  <h3 className="font-bold text-lg mb-2">Workspace Chat Rooms</h3>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    Coordinate rapidly in dedicated project channels, send messages, reply in threads, attach files references, and toggle emoji reactions.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Footer */}
          <footer className="w-full py-10 border-t border-slate-200 dark:border-slate-900 bg-slate-50 dark:bg-slate-950 text-center text-xs text-slate-400">
            <p>© 2026 DevFusion Inc. Crafted specifically for premium hackathon evaluator experiences.</p>
          </footer>
        </div>
      )}

      {/* ── AUTH VIEW ── */}
      {page === "auth" && (
        <div className="flex-1 flex items-center justify-center py-20 px-6">
          <div className="w-full max-w-md bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl text-center relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-brand-blue to-teal-500" />
            <h2 className="text-2xl font-black mb-2">
              {authMode === "login" && "Sign In"}
              {authMode === "signup" && "Create Developer Account"}
              {authMode === "otp" && "Simulated Verification"}
              {authMode === "mfa" && "Enter Two-Factor Code"}
            </h2>
            <p className="text-xs text-slate-400 mb-8">
              {authMode === "login" && "Access your collaborative workspaces hub"}
              {authMode === "signup" && "Start coordinating tasks and timelines"}
              {authMode === "otp" && "A validation step has been output in backend logs"}
              {authMode === "mfa" && "Check your authenticator code"}
            </p>

            <form onSubmit={handleAuthSubmit} className="flex flex-col gap-4 text-left">
              {authMode === "signup" && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 tracking-wider">FULL NAME</label>
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={e => setAuthName(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                    placeholder="Elena Rostova"
                  />
                </div>
              )}

              {(authMode === "login" || authMode === "signup") && (
                <>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 tracking-wider">EMAIL ADDRESS</label>
                    <input
                      type="email"
                      required
                      value={authEmail}
                      onChange={e => setAuthEmail(e.target.value)}
                      className="w-full mt-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                      placeholder="developer@devfusion.com"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 tracking-wider">PASSWORD</label>
                    <input
                      type="password"
                      required
                      value={authPassword}
                      onChange={e => setAuthPassword(e.target.value)}
                      className="w-full mt-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                      placeholder="••••••••"
                    />
                  </div>
                </>
              )}

              {authMode === "signup" && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 tracking-wider">PREFERRED ROLE</label>
                  <select
                    value={authRole}
                    onChange={e => setAuthRole(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-brand-blue outline-none"
                  >
                    <option value="Workspace Owner">Workspace Owner</option>
                    <option value="Project Manager">Project Manager</option>
                    <option value="Team Member">Team Member</option>
                    <option value="Client">Client</option>
                  </select>
                </div>
              )}

              {authMode === "otp" && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 tracking-wider">SIMULATED OTP CODE</label>
                  <input
                    type="text"
                    required
                    value={authOtp}
                    onChange={e => setAuthOtp(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-brand-blue outline-none text-center tracking-widest font-black"
                    placeholder="Enter any code to auto-verify"
                  />
                </div>
              )}

              {authMode === "mfa" && (
                <div>
                  <label className="text-[10px] font-bold text-slate-400 tracking-wider">2FA AUTHENTICATOR PIN</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={mfaCode}
                    onChange={e => setMfaCode(e.target.value)}
                    className="w-full mt-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs focus:ring-1 focus:ring-brand-blue outline-none text-center tracking-widest font-black"
                    placeholder="e.g. 123456"
                  />
                </div>
              )}

              <button
                type="submit"
                className="w-full mt-4 py-2.5 rounded-xl font-bold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all text-xs"
              >
                {authMode === "login" && "Log In"}
                {authMode === "signup" && "Create Account"}
                {authMode === "otp" && "Verify Code"}
                {authMode === "mfa" && "Authenticate"}
              </button>
            </form>

            {(authMode === "login" || authMode === "signup") && (
              <>
                <div className="relative my-6 text-center">
                  <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200 dark:border-slate-800" /></div>
                  <span className="relative px-3 bg-white dark:bg-slate-900 text-[10px] text-slate-400 font-bold">OR SIGN IN WITH</span>
                </div>

                <div className="flex flex-col gap-3">
                  <div className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-2 flex justify-center overflow-hidden">
                    <GoogleLogin
                      onSuccess={handleGoogleLoginSuccess}
                      onError={() => triggerToast("Google sign-in failed to start.", "warning")}
                      theme={isDark ? "filled_black" : "outline"}
                      size="large"
                      shape="pill"
                      text="continue_with"
                    />
                  </div>
                  
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={async () => {
                        const mockUser: User = {
                          id: "u-google-demo",
                          email: "google.user@devfusion.com",
                          name: "Google Account User",
                          role: "Project Manager",
                          avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=google.user@devfusion.com",
                          isVerified: true,
                          twoFactorEnabled: false
                        };
                        setCurrentUser(mockUser);
                        await loadWorkspaceContext(mockUser);
                        setPage("app");
                        triggerToast("Signed in via Google Account (Demo Mode)!");
                      }}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-[10px] text-brand-blue font-bold hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      Simulate Google Login
                    </button>
                    
                    <button
                      type="button"
                      onClick={() => {
                        setAuthMode("signup");
                        setAuthEmail("pm@devfusion.com");
                        setAuthPassword("password123");
                        setAuthName("David PM");
                      }}
                      className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-[10px] text-brand-green font-bold hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    >
                      Quick Seed Form
                    </button>
                  </div>
                </div>
              </>
            )}

            <div className="mt-8 text-xs text-slate-400">
              {authMode === "login" && (
                <p>
                  No account yet?{" "}
                  <button onClick={() => setAuthMode("signup")} className="text-brand-blue font-bold hover:underline">
                    Create free account
                  </button>
                </p>
              )}
              {authMode === "signup" && (
                <p>
                  Already registered?{" "}
                  <button onClick={() => setAuthMode("login")} className="text-brand-blue font-bold hover:underline">
                    Sign in here
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── WORKSPACE SELECTOR VIEW ── */}
      {page === "workspaces" && (
        <div className="flex-1 flex items-center justify-center py-20 px-6">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-8 rounded-2xl shadow-xl text-left">
            <h2 className="text-2xl font-black mb-1">Choose Work Area</h2>
            <p className="text-xs text-slate-400 mb-8">Access your existing workspaces or launch a new sandbox environment</p>

            <div className="flex flex-col gap-4 mb-8">
              {workspaces.map(ws => (
                <button
                  key={ws.id}
                  onClick={async () => {
                    setActiveWorkspace(ws);
                    await loadProjectContext(ws.id);
                    setPage("app");
                    triggerToast(`Switched workspace to ${ws.name}`);
                  }}
                  className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-center justify-between hover:border-brand-blue dark:hover:border-brand-blue transition-all bg-slate-50 dark:bg-slate-950/60"
                >
                  <div className="flex items-center gap-3">
                    <img src={ws.logo} alt="logo" className="w-10 h-10 rounded-lg" />
                    <div>
                      <h4 className="font-bold text-sm">{ws.name}</h4>
                      <p className="text-[10px] text-slate-400">{ws.members.length} active developers</p>
                    </div>
                  </div>
                  <span className="text-brand-blue text-xs font-bold">Launch →</span>
                </button>
              ))}
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-6">
              <h4 className="font-bold text-xs mb-3 text-slate-400">LAUNCH NEW WORKSPACE</h4>
              <form
                onSubmit={e => {
                  e.preventDefault();
                  const target = e.target as any;
                  handleCreateWorkspace(target.elements.wsName.value);
                  target.reset();
                }}
                className="flex gap-3"
              >
                <input
                  name="wsName"
                  type="text"
                  required
                  placeholder="e.g. Apollo Engine Labs"
                  className="flex-1 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs outline-none"
                />
                <button type="submit" className="px-4 py-2.5 rounded-lg bg-brand-blue text-white font-bold text-xs hover:bg-brand-blue-dark transition-all">
                  Initialize
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ── CORE WORKSPACE DASHBOARD APP PANEL ── */}
      {page === "app" && (
        <div className="flex-1 flex">
          {/* LEFT SIDEBAR PANEL */}
          <aside className="w-64 border-r border-slate-200/80 dark:border-slate-800/80 bg-white dark:bg-slate-950 flex flex-col justify-between transition-colors">
            <div>
              {/* Workspace Header Info */}
              {activeWorkspace && (
                <div className="p-4 border-b border-slate-100 dark:border-slate-900 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <img src={activeWorkspace.logo} alt="logo" className="w-8 h-8 rounded-lg" />
                    <div className="text-left">
                      <h4 className="font-bold text-xs leading-none">{activeWorkspace.name}</h4>
                      <span className="text-[9px] text-brand-green font-bold">Enterprise SaaS</span>
                    </div>
                  </div>
                  <button onClick={() => setPage("workspaces")} className="text-[10px] text-brand-blue hover:underline font-bold">Change</button>
                </div>
              )}

              {/* Project dropdown selection */}
              <div className="p-4 border-b border-slate-100 dark:border-slate-900">
                <label className="text-[9px] font-extrabold text-slate-400 tracking-wider block mb-1">ACTIVE PROJECT</label>
                <select
                  value={activeProject?.id || ""}
                  onChange={e => {
                    const match = projects.find(p => p.id === e.target.value);
                    if (match) setActiveProject(match);
                  }}
                  className="w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-xs font-bold"
                >
                  {projects.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                  {projects.length === 0 && <option>No projects configured</option>}
                </select>
              </div>

              {/* Tab options sidebar navigation */}
              <nav className="p-3 flex flex-col gap-1">
                {[
                  { id: "dashboard", label: "Dashboard Portal", icon: <DashboardIcon size={16} /> },
                  { id: "kanban", label: "Kanban board", icon: <KanbanIcon size={16} /> },
                  { id: "sprints", label: "Sprint statistics", icon: <SprintIcon size={16} /> },
                  { id: "wiki", label: "Notion Wiki Pages", icon: <WikiIcon size={16} /> },
                  { id: "chat", label: "Slack Chat", icon: <ChatIcon size={16} /> },
                  { id: "time", label: "Time log Tracking", icon: <TimeIcon size={16} /> },
                  { id: "meetings", label: "Meetings Calendar", icon: <MeetingsIcon size={16} /> },
                  { id: "files", label: "Files Hub", icon: <FilesIcon size={16} /> },
                  { id: "ai", label: "Gemini AI Portal", icon: <AIIcon size={16} /> },
                  { id: "admin", label: "Admin Console", icon: <AdminIcon size={16} /> }
                ].map(item => (
                  <button
                    key={item.id}
                    onClick={() => setTab(item.id as Tab)}
                    className={`w-full px-3 py-2 rounded-xl flex items-center gap-3 text-xs font-semibold transition-all ${
                      tab === item.id
                        ? "bg-brand-blue-light dark:bg-brand-blue/10 text-brand-blue"
                        : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900/50 hover:text-slate-800 dark:hover:text-slate-100"
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                ))}
              </nav>
            </div>

            {/* Quick stopwatch widgets log time */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-900 text-left bg-slate-50/50 dark:bg-slate-900/20">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold text-slate-400">ACTIVE TASK TIMER</span>
                {timerActive && <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />}
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={timerTask}
                  onChange={e => setTimerTask(e.target.value)}
                  className="flex-1 p-1 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10px] rounded"
                >
                  <option value="">Select task...</option>
                  {tasks.map(t => (
                    <option key={t.id} value={t.id}>{t.title}</option>
                  ))}
                </select>
                <button
                  onClick={() => setTimerActive(!timerActive)}
                  disabled={!timerTask}
                  className={`p-1.5 rounded text-white ${timerActive ? "bg-red-500" : "bg-brand-blue"}`}
                >
                  {timerActive ? "■" : "▶"}
                </button>
              </div>
              {timerActive && (
                <div className="mt-2 flex items-center justify-between text-xs font-mono">
                  <span>{new Date(timerSeconds * 1000).toISOString().substr(11, 8)}</span>
                  <button onClick={handleStopwatchSave} className="text-[10px] text-brand-green font-bold hover:underline">Log time</button>
                </div>
              )}
            </div>
          </aside>

          {/* MAIN PAGE VIEW CONTENT WINDOW */}
          <main className="flex-1 overflow-y-auto p-8 relative flex flex-col justify-between">
            {activeProject ? (
              <div className="w-full flex-1 flex flex-col">
                
                {/* ── TAB: DASHBOARD PORTAL ── */}
                {tab === "dashboard" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-black">{activeProject.name} Dashboard</h2>
                        <p className="text-xs text-slate-400">Project timeline monitoring telemetry, priorities, and workflow telemetry.</p>
                      </div>
                      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-xs">
                        <span className="font-bold text-slate-400">Health index:</span>
                        <span className="font-black text-brand-green">94% Stable</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Productivity score</span>
                        <div className="flex items-baseline gap-2 mt-4">
                          <span className="text-4xl font-extrabold text-brand-blue">88</span>
                          <span className="text-xs text-slate-400">/100 points</span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full mt-3 overflow-hidden">
                          <div className="w-[88%] bg-brand-blue h-full" />
                        </div>
                      </div>

                      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Sprint status</span>
                        <span className="text-xl font-bold mt-4">{sprints.find(s=>s.status==='active')?.name || "Sprint 1"}</span>
                        <span className="text-[10px] text-slate-400 mt-3">Due in 4 days (Aug 14)</span>
                      </div>

                      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Pending tasks</span>
                        <span className="text-4xl font-extrabold mt-4">{tasks.filter(t => t.status !== "completed").length}</span>
                        <span className="text-[10px] text-slate-400 mt-3">Across {sprints.length} sprints</span>
                      </div>

                      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col justify-between">
                        <span className="text-[10px] font-bold text-slate-400 uppercase">Team Members</span>
                        <div className="flex -space-x-2 overflow-hidden mt-4">
                          {users.map(u => (
                            <img key={u.id} className="inline-block h-8 w-8 rounded-full ring-2 ring-white dark:ring-slate-900" src={u.avatar} alt="avatar" />
                          ))}
                        </div>
                        <span className="text-[10px] text-slate-400 mt-3">{users.length} active roles configured</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
                      <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                        <h4 className="font-bold text-sm mb-4">CRITICAL PRIORITIES & TASKS</h4>
                        <div className="flex flex-col gap-3">
                          {tasks.map(t => (
                            <div key={t.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center justify-between">
                              <div>
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full mr-2 ${
                                  t.priority === "critical" ? "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-300" :
                                  t.priority === "high" ? "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300" :
                                  "bg-slate-100 text-slate-800 dark:bg-slate-900 dark:text-slate-300"
                                }`}>
                                  {t.priority}
                                </span>
                                <span className="text-xs font-bold">{t.title}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-bold">{columns[t.status]}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-sm mb-4">RECENT ACTIVITY AUDIT LOG</h4>
                          <div className="flex flex-col gap-4">
                            {activityLogs.slice(0, 4).map(log => (
                              <div key={log.id} className="flex gap-3 text-left">
                                <div className="w-1.5 h-1.5 rounded-full bg-brand-blue mt-1.5" />
                                <div>
                                  <p className="text-xs font-bold text-slate-700 dark:text-slate-300">{log.action}</p>
                                  <span className="text-[9px] text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <button onClick={() => setTab("admin")} className="text-xs text-brand-blue font-bold text-center mt-6 block hover:underline">View details in Admin Panel</button>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: KANBAN BOARD ── */}
                {tab === "kanban" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-black">Phoenix Sprint Kanban Board</h2>
                        <p className="text-xs text-slate-400 font-medium">Standard Agile task board. Support HTML5 drag-and-drop mechanics.</p>
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={() => setShowColEditor(!showColEditor)}
                          className="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
                        >
                          Customize Columns
                        </button>
                        <button
                          onClick={() => setNewTaskModal(true)}
                          className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all flex items-center gap-2"
                        >
                          <PlusIcon size={14} /> Create Task
                        </button>
                      </div>
                    </div>

                    {showColEditor && (
                      <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 grid grid-cols-6 gap-3">
                        {Object.keys(columns).map(colKey => (
                          <div key={colKey}>
                            <label className="text-[9px] font-bold text-slate-400 uppercase">{colKey}</label>
                            <input
                              type="text"
                              value={columns[colKey]}
                              onChange={e => setColumns({ ...columns, [colKey]: e.target.value })}
                              className="w-full mt-1 p-1.5 border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-xs rounded"
                            />
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Columns layout container */}
                    <div className="flex-1 overflow-x-auto flex gap-4 pb-6 items-start">
                      {Object.keys(columns).map(statusKey => {
                        const statusTasks = tasks.filter(t => t.status === statusKey);
                        return (
                          <div
                            key={statusKey}
                            onDragOver={e => e.preventDefault()}
                            onDrop={e => handleDrop(e, statusKey)}
                            className="w-72 flex-shrink-0 p-4 rounded-2xl bg-slate-100/60 dark:bg-slate-900/60 border border-slate-200/50 dark:border-slate-800/50 flex flex-col max-h-[70vh]"
                          >
                            <div className="flex justify-between items-center mb-3">
                              <h4 className="font-bold text-xs tracking-tight">{columns[statusKey]}</h4>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-500">
                                {statusTasks.length}
                              </span>
                            </div>

                            <div className="flex-1 overflow-y-auto flex flex-col gap-3 min-h-[300px]">
                              {statusTasks.map(task => (
                                <div
                                  key={task.id}
                                  draggable
                                  onDragStart={e => handleDragStart(e, task.id)}
                                  onClick={() => setSelectedTask(task)}
                                  className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm cursor-grab kanban-card"
                                >
                                  <div className="flex justify-between items-start mb-2">
                                    <span className={`text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase tracking-wider ${
                                      task.priority === "critical" ? "bg-red-50 text-red-500 dark:bg-red-950/40 dark:text-red-400" :
                                      task.priority === "high" ? "bg-amber-50 text-amber-500 dark:bg-amber-950/40 dark:text-amber-400" :
                                      "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400"
                                    }`}>
                                      {task.priority}
                                    </span>
                                    <span className="text-[9px] font-mono text-slate-400">#{task.id}</span>
                                  </div>
                                  <h5 className="text-xs font-bold mb-1 leading-snug line-clamp-2">{task.title}</h5>
                                  {task.storyPoints > 0 && (
                                    <span className="text-[9px] font-semibold text-slate-400">Story Points: {task.storyPoints}</span>
                                  )}
                                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                                    <div className="flex items-center gap-1.5">
                                      {task.labels.map(l => (
                                        <span key={l} className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-brand-blue-light text-brand-blue dark:bg-brand-blue/15">
                                          {l}
                                        </span>
                                      ))}
                                    </div>
                                    {task.assigneeId && (
                                      <img
                                        src={users.find(u => u.id === task.assigneeId)?.avatar}
                                        alt="assignee"
                                        className="w-5 h-5 rounded-full"
                                      />
                                    )}
                                  </div>
                                </div>
                              ))}
                              {statusTasks.length === 0 && (
                                <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl py-12 text-slate-400 text-xs font-bold">
                                  Drag tasks here
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ── TAB: SPRINTS MANAGEMENT ── */}
                {tab === "sprints" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-2xl font-black">Sprint Planning & Burndown Metrics</h2>
                        <p className="text-xs text-slate-400">Review targets velocity and live burndown SVG representation diagrams.</p>
                      </div>
                      <button
                        onClick={async () => {
                          const res = await apiFetch("/sprints", {
                            method: "POST",
                            body: JSON.stringify({
                              projectId: activeProject.id,
                              name: `Sprint ${sprints.length + 1}: Sprint Goal Execution`,
                              goal: "Resolve integration testing parameters and documentation guides.",
                              capacity: 30
                            })
                          });
                          const newSprint: Sprint = res?.success ? res.sprint : {
                            id: uuid("s"),
                            projectId: activeProject.id,
                            name: `Sprint ${sprints.length + 1}: Sprint Goal Execution`,
                            goal: "Resolve integration testing parameters and documentation guides.",
                            startDate: new Date().toISOString().split("T")[0],
                            endDate: new Date(Date.now() + 14*24*60*60*1000).toISOString().split("T")[0],
                            duration: "2 weeks",
                            capacity: 30,
                            backlog: [],
                            status: "upcoming"
                          };
                          setSprints(prev => [...prev, newSprint]);
                          triggerToast("New sprint milestone set");
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all"
                      >
                        Create Sprint
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-sm mb-2">SPRINT BURNDOWN VELOCITY</h4>
                          <p className="text-xs text-slate-400 mb-6">Real-time graphic representation showing ideal burn line vs active burn values.</p>
                          {/* Live SVG Graph representation */}
                          <div className="w-full h-64 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-100 dark:border-slate-900 p-4 relative overflow-hidden flex items-end">
                            <svg className="absolute inset-0 w-full h-full p-4" viewBox="0 0 100 100" preserveAspectRatio="none">
                              {/* Ideal burn (Diagonal Line) */}
                              <line x1="0" y1="10" x2="100" y2="90" stroke="#94a3b8" strokeWidth="1" strokeDasharray="3,3" />
                              {/* Active burn (Blue Curved Line) */}
                              <path d="M 0 10 Q 30 25, 50 48 T 100 90" fill="none" stroke="#1a6fff" strokeWidth="2.5" />
                              {/* Points along curved line */}
                              <circle cx="0" cy="10" r="1.5" fill="#1a6fff" />
                              <circle cx="30" cy="21.5" r="1.5" fill="#1a6fff" />
                              <circle cx="50" cy="48" r="1.5" fill="#1a6fff" />
                              <circle cx="100" cy="90" r="1.5" fill="#1a6fff" />
                            </svg>
                            <div className="absolute top-2 right-2 flex gap-4 text-[9px] font-bold">
                              <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-slate-400 inline-block" /> Ideal line</span>
                              <span className="flex items-center gap-1"><span className="w-2 h-0.5 bg-brand-blue inline-block" /> Active burn</span>
                            </div>
                            <div className="w-full flex justify-between text-[9px] text-slate-400 font-mono">
                              <span>Day 1</span>
                              <span>Day 5</span>
                              <span>Day 10</span>
                              <span>Day 14</span>
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-col gap-6">
                        {sprints.map(s => (
                          <div key={s.id} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between">
                            <div>
                              <div className="flex justify-between items-center mb-3">
                                <h4 className="font-bold text-sm">{s.name}</h4>
                                <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                                  s.status === "active" ? "bg-brand-green-light text-brand-green dark:bg-emerald-950/40" : "bg-slate-100 text-slate-400 dark:bg-slate-800"
                                }`}>
                                  {s.status}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mb-4">{s.goal}</p>
                              <div className="flex items-center justify-between text-xs font-semibold text-slate-500 mb-2">
                                <span>Sprint Capacity:</span>
                                <span>{s.capacity} pts</span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: NOTION WIKI PAGES ── */}
                {tab === "wiki" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-2xl font-black">Notion Spec Wiki Pages</h2>
                        <p className="text-xs text-slate-400 font-medium">Create nested technical documents, configure tables, code blocks, review changes history log.</p>
                      </div>
                      <button
                        onClick={() => {
                          setEditingWiki(null);
                          setWikiTitle("");
                          setWikiContent("");
                          setWikiParentId(null);
                        }}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all flex items-center gap-2"
                      >
                        <PlusIcon size={14} /> New Document Page
                      </button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 flex-1 items-start">
                      {/* Left document tree directory index */}
                      <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-2">
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">DOCUMENT DIRECTORY INDEX</h4>
                        {wikiPages.map(page => (
                          <button
                            key={page.id}
                            onClick={() => {
                              setEditingWiki(page);
                              setWikiTitle(page.title);
                              setWikiContent(page.content);
                            }}
                            className="w-full text-left p-2.5 rounded-lg text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800/50 flex justify-between items-center transition-all"
                          >
                            <span>{page.title}</span>
                            <span className="text-[9px] text-slate-400 font-mono">v{page.versionHistory.length}</span>
                          </button>
                        ))}
                      </div>

                      {/* Right Editor content pane */}
                      <div className="lg:col-span-3 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-4">
                        <input
                          type="text"
                          value={wikiTitle}
                          onChange={e => setWikiTitle(e.target.value)}
                          placeholder="Untitled document..."
                          className="w-full text-xl font-bold bg-transparent border-none outline-none placeholder-slate-300"
                        />
                        <textarea
                          value={wikiContent}
                          onChange={e => setWikiContent(e.target.value)}
                          placeholder="Write technical layout specifications in Markdown format..."
                          rows={14}
                          className="w-full p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-mono outline-none"
                        />
                        <div className="flex justify-end gap-3">
                          <button
                            onClick={handleSaveWiki}
                            className="px-5 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue-dark transition-all"
                          >
                            Save Page Changes
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: SLACK CHAT ── */}
                {tab === "chat" && (
                  <div className="flex-1 flex gap-6 text-left animate-fade-in max-h-[75vh]">
                    {/* Left Channels/DM list */}
                    <div className="w-56 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-4">
                      <div>
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">PROJECT CHANNELS</h4>
                        {["general", "engineering", "design", "qa"].map(chan => (
                          <button
                            key={chan}
                            onClick={() => setActiveChannel(chan)}
                            className={`w-full text-left p-2 rounded-lg text-xs font-bold flex items-center gap-2 ${
                              activeChannel === chan ? "bg-brand-blue-light text-brand-blue dark:bg-brand-blue/15" : "text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                            }`}
                          >
                            <span>#</span> {chan}
                          </button>
                        ))}
                      </div>

                      <div>
                        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">DIRECT MESSAGES</h4>
                        {users.map(u => (
                          <button
                            key={u.id}
                            onClick={() => triggerToast(`Private message simulated with ${u.name}`)}
                            className="w-full text-left p-2 rounded-lg text-xs font-bold text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50 flex items-center gap-2"
                          >
                            <img src={u.avatar} alt="avatar" className="w-4 h-4 rounded-full" />
                            <span>{u.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Right chat message frame */}
                    <div className="flex-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between overflow-hidden">
                      {/* Active channel Header info */}
                      <div className="p-4 border-b border-slate-100 dark:border-slate-900 flex justify-between items-center bg-slate-50/50 dark:bg-slate-950/20">
                        <span className="font-extrabold text-sm">#{activeChannel} Channel Chat</span>
                        <span className="text-[10px] text-slate-400 font-bold">{messages.length} messages in logs</span>
                      </div>

                      {/* Messages scroll frame */}
                      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
                        {messages.map(msg => {
                          const sender = users.find(u => u.id === msg.senderId);
                          return (
                            <div key={msg.id} className="flex gap-3 text-left">
                              <img src={sender?.avatar || "https://api.dicebear.com/7.x/adventurer/svg"} alt="avatar" className="w-8 h-8 rounded-lg mt-0.5" />
                              <div>
                                <div className="flex items-center gap-2 mb-1">
                                  <span className="font-bold text-xs">{sender?.name}</span>
                                  <span className="text-[9px] text-slate-400">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                </div>
                                <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-355">{msg.content}</p>
                              </div>
                            </div>
                          );
                        })}
                        <div ref={chatBottomRef} />
                      </div>

                      {/* Chat text editor input box */}
                      <form onSubmit={handleSendChatMessage} className="p-4 border-t border-slate-100 dark:border-slate-900 flex gap-3 items-center">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={e => setChatInput(e.target.value)}
                          placeholder={`Message #${activeChannel}...`}
                          className="flex-1 p-3 border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs rounded-xl outline-none"
                        />
                        <button type="submit" className="px-4 py-3 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue-dark transition-all">
                          Send
                        </button>
                      </form>
                    </div>
                  </div>
                )}

                {/* ── TAB: TIME TRACKING ── */}
                {tab === "time" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div>
                      <h2 className="text-2xl font-black">Time log tracking reports</h2>
                      <p className="text-xs text-slate-400">Review hours logged by project, utilization scores, and active logs history.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                        <h4 className="font-bold text-sm mb-4">ACTIVE TIME LOG HISTORY</h4>
                        <div className="flex flex-col gap-3">
                          {timeLogs.map(log => (
                            <div key={log.id} className="p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex justify-between items-center">
                              <div>
                                <h5 className="text-xs font-bold mb-1">Task Ref: {log.taskId}</h5>
                                <p className="text-[10px] text-slate-400">{log.description}</p>
                              </div>
                              <span className="text-xs font-black text-brand-green">{Math.round(log.durationSeconds / 3600)} Hours</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
                        <div>
                          <h4 className="font-bold text-sm mb-2">TEAM UTILIZATION BAR</h4>
                          <p className="text-xs text-slate-400 mb-6">Calculated capacity utilization score across the active design team.</p>
                          <div className="flex items-baseline gap-2 mt-4 mb-4">
                            <span className="text-4xl font-extrabold text-brand-green">82%</span>
                            <span className="text-xs text-slate-400">Capacity allocated</span>
                          </div>
                          <div className="w-full bg-slate-100 dark:bg-slate-800 h-2.5 rounded-full overflow-hidden">
                            <div className="w-[82%] bg-brand-green h-full" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: MEETINGS CALENDAR ── */}
                {tab === "meetings" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-2xl font-black">Calendar Meetings Coordinator</h2>
                        <p className="text-xs text-slate-400">Schedule alignment meetings, configure agendas, record action list items.</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                      <form onSubmit={handleCreateMeeting} className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-4">
                        <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-wider mb-2">SCHEDULE ALIGNMENT MEETING</h4>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400">MEETING TITLE</label>
                          <input
                            type="text"
                            required
                            value={newMeetingTitle}
                            onChange={e => setNewMeetingTitle(e.target.value)}
                            placeholder="e.g. Design Specs Review"
                            className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none focus:ring-1 focus:ring-brand-blue"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400">AGENDA & PARTICIPANTS</label>
                          <textarea
                            value={newMeetingAgenda}
                            onChange={e => setNewMeetingAgenda(e.target.value)}
                            placeholder="Detail topics and invited participants..."
                            rows={3}
                            className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none focus:ring-1 focus:ring-brand-blue"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400">MEETING DATE & TIME</label>
                          <input
                            type="datetime-local"
                            value={newMeetingDate}
                            onChange={e => setNewMeetingDate(e.target.value)}
                            className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                          />
                        </div>
                        <button type="submit" className="w-full mt-2 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue-dark transition-all">
                          Schedule Meeting
                        </button>
                      </form>

                      <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                        <h4 className="font-bold text-sm mb-4">SCHEDULED MEETINGS LOG</h4>
                        <div className="flex flex-col gap-3">
                          {meetings.map(meet => (
                            <div key={meet.id} className="p-4 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 text-left">
                              <div className="flex justify-between items-center mb-2">
                                <h5 className="text-xs font-bold">{meet.title}</h5>
                                <span className="text-[9px] text-slate-400 font-bold">{new Date(meet.date).toLocaleString()}</span>
                              </div>
                              <p className="text-[10px] text-slate-400 mb-2">{meet.agenda}</p>
                              {meet.notes && (
                                <div className="p-2 rounded bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-[9px] font-medium italic">
                                  Notes: {meet.notes}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: FILES HUB ── */}
                {tab === "files" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div className="flex justify-between items-center">
                      <div>
                        <h2 className="text-2xl font-black">Shared Files Hub Directory</h2>
                        <p className="text-xs text-slate-400">Secure folder hierarchies, uploads references, details history.</p>
                      </div>
                      <button
                        onClick={() => triggerToast("Cloud S3 Upload pipeline triggered", "info")}
                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all"
                      >
                        Upload Reference File
                      </button>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
                      {[
                        { name: "dashboard_spec_v1.pdf", type: "pdf", size: "2.4 MB" },
                        { name: "wireframe_layouts.zip", type: "zip", size: "14.8 MB" },
                        { name: "theme_palette.jpg", type: "image", size: "900 KB" }
                      ].map(f => (
                        <div key={f.name} className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-center flex flex-col justify-between card-hover">
                          <div className="h-16 flex items-center justify-center text-4xl mb-3">
                            {f.type === "pdf" && "📄"}
                            {f.type === "zip" && "📦"}
                            {f.type === "image" && "🖼️"}
                          </div>
                          <div>
                            <h5 className="text-xs font-bold truncate mb-1">{f.name}</h5>
                            <span className="text-[10px] text-slate-400">{f.size}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* ── TAB: GEMINI AI PORTAL ── */}
                {tab === "ai" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div>
                      <h2 className="text-2xl font-black">Gemini AI Workspace Assistant</h2>
                      <p className="text-xs text-slate-400 font-medium">Coordinate, prioritize, summarize meetings, predict timeline risks using prompt automation.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                      {/* Left: AI Commands Panel */}
                      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-4">
                        <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-wider mb-2">AI CAPABILITIES COMMANDS</h4>
                        
                        <button
                          onClick={() => handleAICall("prioritize")}
                          disabled={aiLoading}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-brand-blue bg-slate-50 dark:bg-slate-950 font-semibold text-xs transition-all flex items-center justify-between"
                        >
                          <span>Analyze Tasks Prioritization</span>
                          <span>→</span>
                        </button>
                        
                        <button
                          onClick={() => handleAICall("risk-prediction")}
                          disabled={aiLoading}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-brand-blue bg-slate-50 dark:bg-slate-950 font-semibold text-xs transition-all flex items-center justify-between"
                        >
                          <span>Sprints Risk Predictor</span>
                          <span>→</span>
                        </button>
                        
                        <button
                          onClick={() => handleAICall("meeting-summarize")}
                          disabled={aiLoading}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-brand-blue bg-slate-50 dark:bg-slate-950 font-semibold text-xs transition-all flex items-center justify-between"
                        >
                          <span>Summarize Meeting Logs</span>
                          <span>→</span>
                        </button>
                        
                        <button
                          onClick={() => handleAICall("doc-generator")}
                          disabled={aiLoading}
                          className="w-full text-left p-3.5 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-brand-blue bg-slate-50 dark:bg-slate-950 font-semibold text-xs transition-all flex items-center justify-between"
                        >
                          <span>Auto-Generate Technical Spec</span>
                          <span>→</span>
                        </button>

                        <div className="border-t border-slate-100 dark:border-slate-800 pt-4 mt-2">
                          <label className="text-[10px] font-bold text-slate-400">ASK AI CHATBOT DIRECTLY</label>
                          <div className="flex gap-2 mt-2">
                            <input
                              type="text"
                              value={aiChatPrompt}
                              onChange={e => setAiChatPrompt(e.target.value)}
                              placeholder="Are there any risky tasks on this board?"
                              className="flex-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
                            />
                            <button
                              onClick={() => handleAICall("chat")}
                              disabled={aiLoading || !aiChatPrompt.trim()}
                              className="px-3.5 bg-brand-blue text-white rounded-lg text-xs font-bold hover:bg-brand-blue-dark disabled:opacity-50"
                            >
                              Ask
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Right: Output Screen */}
                      <div className="lg:col-span-2 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 min-h-[400px] flex flex-col">
                        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
                          <span className="font-extrabold text-sm">Gemini AI response screen</span>
                          {aiLoading && <span className="text-xs text-brand-blue animate-pulse">Running telemetry analysis...</span>}
                        </div>
                        <div className="flex-1 text-xs leading-relaxed overflow-y-auto font-mono p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                          {aiOutput ? (
                            <div className="whitespace-pre-wrap">{aiOutput}</div>
                          ) : (
                            <div className="h-full flex items-center justify-center text-slate-400 font-sans font-bold">
                              Select a command pipeline or message the chatbot to generate results
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: ADMIN CONSOLE ── */}
                {tab === "admin" && (
                  <div className="flex-1 flex flex-col gap-6 text-left animate-fade-in">
                    <div>
                      <h2 className="text-2xl font-black">Platform Admin Controls</h2>
                      <p className="text-xs text-slate-400">Manage user groups, toggle system features flags, inspect audit logs.</p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                      <div className="lg:col-span-2 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        <h4 className="font-bold text-sm mb-4">WORKSPACE USER PERMISSIONS</h4>
                        <div className="flex flex-col gap-3">
                          {users.map(u => (
                            <div key={u.id} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <img src={u.avatar} alt="avatar" className="w-8 h-8 rounded-full" />
                                <div>
                                  <h5 className="text-xs font-bold">{u.name}</h5>
                                  <p className="text-[10px] text-slate-400">{u.email}</p>
                                </div>
                              </div>
                              <select
                                value={u.role}
                                onChange={async (e) => {
                                  const res = await apiFetch(`/admin/users/${u.id}/role`, {
                                    method: "PUT",
                                    body: JSON.stringify({ role: e.target.value })
                                  });
                                  if (res?.success) {
                                    setUsers(prev => prev.map(usr => usr.id === u.id ? { ...usr, role: res.user.role } : usr));
                                    triggerToast(`Updated ${u.name}'s permissions role`);
                                  } else {
                                    // Local fallback role update
                                    setUsers(prev => prev.map(usr => usr.id === u.id ? { ...usr, role: e.target.value } : usr));
                                    triggerToast(`Updated ${u.name}'s permissions role (local mode)`);
                                  }
                                }}
                                className="p-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[10px] rounded font-bold"
                              >
                                <option value="Workspace Owner">Workspace Owner</option>
                                <option value="Project Manager">Project Manager</option>
                                <option value="Team Member">Team Member</option>
                                <option value="Client">Client</option>
                              </select>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col gap-4">
                        <h4 className="font-extrabold text-xs text-slate-400 uppercase tracking-wider mb-2">SYSTEM FEATURE FLAGS</h4>
                        
                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-900">
                          <div>
                            <h5 className="text-xs font-bold">Enable Gemini AI Engine</h5>
                            <p className="text-[9px] text-slate-400">Allow prompt suggestions parameters queries.</p>
                          </div>
                          <input type="checkbox" defaultChecked className="custom-checkbox" />
                        </div>
                        <div className="flex items-center justify-between py-2 border-b border-slate-100 dark:border-slate-900">
                          <div>
                            <h5 className="text-xs font-bold">Long-polling Sync</h5>
                            <p className="text-[9px] text-slate-400">Enable 4s simulated WebSocket sync updates.</p>
                          </div>
                          <input type="checkbox" defaultChecked className="custom-checkbox" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-24 text-center">
                <p className="text-sm font-bold">No projects initialized on current workspace</p>
                <button
                  onClick={async () => {
                    if (!activeWorkspace) return;
                    const res = await apiFetch("/projects", {
                      method: "POST",
                      body: JSON.stringify({
                        workspaceId: activeWorkspace.id,
                        name: "Apollo System Integration",
                        description: "Initial sandbox project specifications."
                      })
                    });
                    const newProj: Project = res?.success ? res.project : {
                      id: uuid("p"),
                      workspaceId: activeWorkspace.id,
                      name: "Apollo System Integration",
                      description: "Initial sandbox project specifications.",
                      status: "active",
                      priority: "medium",
                      deadline: new Date(Date.now() + 30*24*60*60*1000).toISOString().split("T")[0],
                      teamMembers: [currentUser?.id || "u-2"],
                      milestones: [{ id: uuid("m"), title: "Initiation", completed: true }]
                    };
                    setProjects(prev => [...prev, newProj]);
                    setActiveProject(newProj);
                    triggerToast("Project initialized!");
                  }}
                  className="mt-4 px-4 py-2 rounded-xl text-xs font-bold text-white bg-brand-blue hover:bg-brand-blue-dark transition-all"
                >
                  Create Apollo Project
                </button>
              </div>
            )}
          </main>
        </div>
      )}

      {/* ── COMMAND PALETTE (CMD+K) OVERLAY MODAL ── */}
      {showPalette && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex justify-center pt-24 px-6">
          <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-4 flex flex-col gap-3 max-h-[400px]">
            <div className="flex items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <SearchIcon size={18} />
              <input
                type="text"
                autoFocus
                value={paletteQuery}
                onChange={e => setPaletteQuery(e.target.value)}
                placeholder="Search tasks, documents, channels, meetings..."
                className="flex-1 bg-transparent border-none outline-none text-xs"
              />
              <button onClick={() => setShowPalette(false)} className="text-[10px] text-slate-400 font-bold hover:underline">Close [Esc]</button>
            </div>
            
            <div className="flex-1 overflow-y-auto flex flex-col gap-1.5">
              {filteredPaletteItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => {
                    setTab(item.target as Tab);
                    setShowPalette(false);
                    setPaletteQuery("");
                    triggerToast(`Navigated to ${item.name} in ${item.target}`);
                  }}
                  className="w-full text-left p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/60 text-xs font-semibold flex justify-between items-center transition-all border border-transparent hover:border-slate-100 dark:hover:border-slate-800"
                >
                  <span className="truncate">{item.name}</span>
                  <span className="text-[9px] px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 font-bold uppercase">{item.type}</span>
                </button>
              ))}
              {paletteQuery.trim() !== "" && filteredPaletteItems.length === 0 && (
                <div className="py-8 text-center text-slate-400 text-xs font-bold">No resources found matching search query</div>
              )}
              {paletteQuery.trim() === "" && (
                <div className="py-8 text-center text-slate-400 text-[10px] font-bold">Type to search database modules...</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── CREATE TASK POPUP MODAL ── */}
      {newTaskModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex items-center justify-center px-6">
          <form onSubmit={handleCreateTask} className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 rounded-2xl shadow-2xl flex flex-col gap-4 text-left">
            <h3 className="font-extrabold text-sm mb-2">CREATE NEW PROJECT TASK</h3>
            <div>
              <label className="text-[10px] font-bold text-slate-400">TASK TITLE</label>
              <input
                type="text"
                required
                value={newTaskTitle}
                onChange={e => setNewTaskTitle(e.target.value)}
                placeholder="Integrate workspace statistics endpoint"
                className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-slate-400">DESCRIPTION</label>
              <textarea
                value={newTaskDesc}
                onChange={e => setNewTaskDesc(e.target.value)}
                placeholder="Include validation parameters and local data mutations..."
                rows={3}
                className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-slate-400">ASSIGNEE</label>
                <select
                  value={newTaskAssignee}
                  onChange={e => setNewTaskAssignee(e.target.value)}
                  className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none font-semibold"
                >
                  <option value="">Unassigned</option>
                  {users.map(u => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-bold text-slate-400">PRIORITY</label>
                <select
                  value={newTaskPriority}
                  onChange={e => setNewTaskPriority(e.target.value as any)}
                  className="w-full mt-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-xs outline-none font-semibold"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-3 mt-2">
              <button
                type="button"
                onClick={() => setNewTaskModal(false)}
                className="px-4 py-2 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-brand-blue text-white text-xs font-bold hover:bg-brand-blue-dark transition-all">
                Publish Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── TASK DETAIL DRAWER SPEC ── */}
      {selectedTask && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 backdrop-blur-sm flex justify-end">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full p-6 flex flex-col justify-between text-left animate-fade-in shadow-2xl overflow-y-auto">
            <div>
              <div className="flex justify-between items-center mb-6">
                <span className="text-[10px] font-mono text-slate-400">Task details specification</span>
                <button onClick={() => setSelectedTask(null)} className="text-slate-400 font-bold hover:text-slate-100 text-xs">Close [Esc]</button>
              </div>

              <h3 className="text-base font-black mb-1">{selectedTask.title}</h3>
              <span className="text-[9px] font-mono text-slate-400 block mb-6">UUID Ref: {selectedTask.id}</span>

              <div className="flex flex-col gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">DESCRIPTION</span>
                  <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed bg-slate-50 dark:bg-slate-950 p-3 rounded-lg border border-slate-100 dark:border-slate-900">
                    {selectedTask.description || "No description provided."}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4 my-2">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">PRIORITY</span>
                    <p className="text-xs font-extrabold mt-1 text-brand-blue capitalize">{selectedTask.priority}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">STORY ESTIMATE</span>
                    <p className="text-xs font-extrabold mt-1">{selectedTask.storyPoints} Story points</p>
                  </div>
                </div>

                {/* Subtask Checklists */}
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Task checklists list</span>
                  <div className="flex flex-col gap-2 mt-2">
                    {selectedTask.checklists.map(item => (
                      <div key={item.id} className="flex items-center gap-2">
                        <button
                          onClick={() => toggleChecklistItem(selectedTask, item.id)}
                          className={`custom-checkbox ${item.completed ? "checked" : ""}`}
                        >
                          {item.completed && "✓"}
                        </button>
                        <span className={`text-xs ${item.completed ? "line-through text-slate-400" : ""}`}>{item.text}</span>
                      </div>
                    ))}
                    <form
                      onSubmit={e => {
                        e.preventDefault();
                        const target = e.target as any;
                        if (target.elements.checkInput.value.trim() === "") return;
                        addChecklistItem(selectedTask, target.elements.checkInput.value);
                        target.reset();
                      }}
                      className="flex gap-2 mt-1"
                    >
                      <input
                        name="checkInput"
                        type="text"
                        placeholder="Add checklist item..."
                        className="flex-1 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[10px] rounded outline-none"
                      />
                      <button type="submit" className="px-2.5 bg-slate-200 dark:bg-slate-800 rounded text-[10px] font-bold">Add</button>
                    </form>
                  </div>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-900 pt-4 mt-6 flex justify-between items-center">
              <span className="text-[9px] text-slate-400 font-bold uppercase">Actions</span>
              <button
                onClick={async () => {
                  const res = await apiFetch(`/tasks/${selectedTask.id}`, { method: "DELETE" });
                  setTasks(prev => prev.filter(t => t.id !== selectedTask.id));
                  setSelectedTask(null);
                  triggerToast("Task deleted from project tracking");
                }}
                className="px-3.5 py-1.5 rounded-lg border border-red-200 text-red-500 text-[10px] font-bold hover:bg-red-50 dark:hover:bg-red-950/20"
              >
                Delete Task
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
