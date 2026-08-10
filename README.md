# DevFusion Hub - Project Management & Team Collaboration Platform
### Problem Statement 5: Enterprise Project Management & Team Collaboration Platform (Jira + Notion + Slack + GitHub)

DevFusion Hub is a premium, feature-rich SaaS sandbox built to streamline development workflows by combining task tracking, collaborative technical wikis, active team messaging channels, and Gemini-powered artificial intelligence into a single elegant workspace.

---

## 🚀 Key Features Built

- **Unified Home Portal**: Light/Dark aesthetic toggling, interactive features grids, testimonials slider, accordion FAQs, and contact forms.
- **Robust Role-Based Authentication**: Custom Sign-up/Sign-in routines, simulated email code validation steps, simulated password recovery, and optional 2FA verification.
- **Custom Agile Kanban Board**: Interactive HTML5 drag-and-drop mechanics supporting status mutations, points logs, subtasks checklists, and customizable column headings.
- **Sprint Target Analytics**: Active sprint indicators, story capacities, and a live rendering SVG burndown tracking chart.
- **Collaborative Notion Wiki**: Pages directory hierarchies supporting markdown edits, nested articles index, and detailed version history logs.
- **Slack Messaging Simulation**: Room chat channels, DMs lists, attachment links, reactions panels, and automated long-polling synchronization.
- **Stopwatch Time Tracker**: Visual stopwatch widget, active logs list, and overall resource allocation bar graphs.
- **Admin Control Center**: Custom drop-downs to configure user permission levels (Workspace Owner, Project Manager, Team Member, Client), audit action logs, and toggle system flags.
- **Unified Command Palette (⌘K / Ctrl+K)**: Instant overlay search searching across tasks, documents, and meetings to navigate instantly.
- **AI Copilot (Gemini API integration)**: Task prioritization recommendations, sprint risk forecasting, automatic meeting transcript summary, technical documentation drafting, and conversational workspace chatbot.

---

## 📊 Database Schema (ER Diagram)

This entity relation mapping details how records are cataloged in our JSON database layer:

```mermaid
erDiagram
    USER {
        string id PK
        string email
        string name
        string role
        string avatar
        boolean isVerified
        boolean twoFactorEnabled
    }
    WORKSPACE {
        string id PK
        string name
        string logo
        string orgId
        string inviteLink
        string[] departments
        json permissions
    }
    PROJECT {
        string id PK
        string workspaceId FK
        string name
        string description
        string status
        string priority
        string deadline
        json[] milestones
    }
    TASK {
        string id PK
        string projectId FK
        string sprintId FK
        string title
        string description
        string assigneeId FK
        string reporterId FK
        string[] labels
        string priority
        string status
        string dueDate
        json[] checklists
        integer storyPoints
    }
    WIKI_PAGE {
        string id PK
        string projectId FK
        string title
        string content
        string parentId FK
        json[] versionHistory
    }
    MEETING {
        string id PK
        string projectId FK
        string title
        string date
        string agenda
        string[] participants
        string notes
        string[] actionItems
    }
    TIME_LOG {
        string id PK
        string taskId FK
        string userId FK
        string startTime
        integer durationSeconds
        string description
    }
    MESSAGE {
        string id PK
        string projectId FK
        string channelId
        string senderId FK
        string content
        json reactions
        json[] files
        string timestamp
    }
```

---

## 🔑 Test Accounts
You can immediately login with the following test credentials:

| Role | Email | Password |
|---|---|---|
| **Workspace Owner** | `owner@devfusion.com` | `password123` |
| **Project Manager** | `pm@devfusion.com` | `password123` |
| **Team Member** | `member@devfusion.com` | `password123` |
| **Client** | `client@devfusion.com` | `password123` |
| **Admin** | `admin@devfusion.com` | `password123` |

---

## 🛠️ Getting Started & Setup

### Requirements
- **Node.js**: v18 or later
- **pnpm**: Installed globally (`npm install -g pnpm`)

### 1. Setup Backend Server
```bash
cd backend
pnpm install
# Set your Gemini credentials in backend/.env:
# GEMINI_API_KEY=AIzaSy...
pnpm run dev
```

### 2. Launch Client UI
The Vite server will be running on `http://localhost:8443` or as configured in your Figma Make preview panels. To start/install manually:
```bash
# In the workspace root
pnpm install
pnpm run dev
```
Navigate to your preview panel to access the platform.
