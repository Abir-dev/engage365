# Engage365 — CRM & Lead Management Platform

Engage365 is a role-aware Customer Relationship Management (CRM) application built to help teams manage the complete lead lifecycle—from lead intake and review to assignment, follow-up, and performance tracking. It combines dedicated workspaces for administrators, team leads, and employees with a TypeScript API and a PostgreSQL data layer.

<p align="left">
  <a href="https://engage365.vercel.app/"><strong>Live Demo</strong></a> ·
  <a href="https://github.com/Abir-dev/engage365"><strong>Source Code</strong></a>
</p>

![React](https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=20232A)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white)
![Prisma](https://img.shields.io/badge/Prisma-6-2D3748?logo=prisma&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Database-4169E1?logo=postgresql&logoColor=white)

---

## Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [User Roles](#user-roles)
- [Technology Stack](#technology-stack)
- [Application Architecture](#application-architecture)
- [Database Design](#database-design)
- [API Overview](#api-overview)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Available Scripts](#available-scripts)
- [Deployment](#deployment)
- [Security and Production Notes](#security-and-production-notes)
- [Implementation Notes](#implementation-notes)
- [Author](#author)

## Overview

Managing leads across multiple people can become difficult when customer information, ownership, communication history, and follow-up actions are spread across different tools. Engage365 brings these activities into one shared workspace.

The application provides separate dashboards according to a user's role. Administrators can oversee lead activity and team allocation, team leads can work with their team's accessible leads, and employees can manage the leads assigned or made available to them. Search, filtering, sorting, pagination, call reviews, and lead notes help teams keep their day-to-day CRM operations organized.

## Core Features

### 1. Lead Management

- Create and maintain lead records with customer and contact information.
- Track lead source, lead type, current status, follow-up date, remarks, and product or education interest fields.
- View lead details, edit records, and track changes through the lead workflow.
- Support lead approval and rejection workflows for administrator review.
- Assign and unassign leads to team members, including bulk assignment actions.
- Keep notes associated with individual leads.

### 2. Search, Filtering, Sorting, and Pagination

The lead API supports server-side pagination and query-based filtering so that dashboards do not need to load every record at once.

- Search across customer names, contact numbers, email addresses, and lead identifiers.
- Filter by lead status, lead type, and owner/unassigned state.
- Sort by fields such as date, customer name, status, creation date, and update date.
- Choose page sizes of 25, 50, 100, 200, 500, or 1,000 records.
- View pagination metadata such as total records, total pages, and previous/next-page availability.

### 3. Role-Specific Dashboards

- **Admin Dashboard:** lead oversight, analytics, approval actions, employee management, lead assignment, and administrative tools.
- **Team Lead Dashboard:** team-level lead visibility, lead assignment workflows, call reviews, and lead requests.
- **Employee Dashboard:** an individual workspace for accessible leads, updates, call reviews, and lead requests.

### 4. Lead Assignment and Team Mapping

- View team structures and lead allocation.
- Identify unassigned leads and review workload distribution.
- Map administrators, team leads, and employees through employee-mapping sets.
- Reassign leads and manage team allocations.
- The repository's lead-mapping documentation also describes workload analytics and balancing controls.

See [`LEAD_MAPPING_SYSTEM.md`](./LEAD_MAPPING_SYSTEM.md) for the mapping-system notes.

### 5. Call Reviews and Follow-Ups

Call reviews are linked to lead records and stored through the backend API. A review can capture:

- Call date and duration.
- Call type: incoming, outgoing, or missed.
- Customer response: interested, not interested, callback requested, or no answer.
- Discussion notes, remarks, and the next action.
- A 1–10 rating and a follow-up date.
- The user who submitted the review and the optional reviewer.

The call-review API supports create, read, update, and delete operations, including retrieving reviews for a particular lead.

See [`CALL_REVIEW_INTEGRATION.md`](./CALL_REVIEW_INTEGRATION.md) for the integration details.

### 6. Lead Import and Productivity Tools

- Import lead data from spreadsheet files through the spreadsheet-import workflow.
- Normalize spreadsheet columns and map supported fields into lead records.
- Use dashboard analytics and charts to monitor lead status and overall activity.
- Review lead notes and timeline information in the CRM workflow.

### 7. Email Template Library

- Maintain reusable email templates with a name, subject, and message body.
- Select a saved template while preparing an email for a lead with an email address.
- Create, edit, and delete templates through the email-template API.

The repository contains template management and email-composition UI. Configure and verify an external email-delivery provider separately if server-side email sending is required.

### 8. Images and Documents

The administrator dashboard includes an images-and-documents workspace for working with supporting lead or business files.

### 9. In-App Assistant Interface

The frontend includes a chat widget with project-assistant and general-assistant views. The current backend chat route is a basic response scaffold; connect a language-model or assistant service before describing it as a production AI assistant.

## User Roles

The data model defines the following roles:

| Role | Intended workspace |
|---|---|
| `ADMIN` | Overall CRM administration, reporting, lead approvals, team management, and allocation |
| `SUB_ADMIN` | Additional administrative role defined in the data model |
| `TEAM_LEAD` | Team-level lead handling, allocation workflows, and call reviews |
| `EMPLOYEE` | Individual lead handling, updates, and follow-up activities |

The frontend currently maps the Admin, Team Lead, and Employee roles to their respective dashboards. The `SUB_ADMIN` role is currently mapped to the admin dashboard in the application shell.

## Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | React 18, TypeScript | Component-based user interface and application logic |
| Frontend tooling | Vite 5, SWC React plugin | Local development and production builds |
| Routing | React Router 6 | Client-side navigation |
| Styling | Tailwind CSS 3, shadcn/ui, Radix UI | Responsive styling and accessible UI components |
| State and data | React Context and React hooks; Zustand and TanStack Query are also listed in the client dependencies | Shared user state and client-side data workflows |
| Forms and validation | React Hook Form, Zod | Form state and schema validation |
| HTTP | Axios and Fetch API | Communication with the backend API |
| Charts | Recharts | Dashboard visualizations |
| Motion and icons | Framer Motion, Lucide React | UI transitions and icons |
| Backend | Node.js, Express 5, TypeScript | REST API and application services |
| Authentication | JSON Web Tokens, bcryptjs | Token-based authentication and password hashing |
| ORM | Prisma 6 | Database access and schema generation |
| Database | PostgreSQL | Persistent application data; the server dependencies include Neon-compatible database packages |
| Logging | Winston | Server-side logging |
| Spreadsheet support | `xlsx` | Reading spreadsheet data for lead import |
| Deployment | Vercel (live application URL) | Publicly hosted application frontend |

## Application Architecture

Engage365 is organized as a client/server application:

```text
┌────────────────────────────────────┐
│          React + TypeScript         │
│       Vite / Tailwind / UI          │
└─────────────────┬──────────────────┘
                  │ HTTP / JSON
                  │ Axios and Fetch
                  ▼
┌────────────────────────────────────┐
│        Express + TypeScript API     │
│  Auth · Leads · Users · Notes        │
│  Call Reviews · Search · Chat       │
│  Email Templates · Team Mappings    │
└─────────────────┬──────────────────┘
                  │ Prisma Client
                  ▼
┌────────────────────────────────────┐
│             PostgreSQL              │
│  Users · Leads · Notes · Reviews    │
│  Templates · Employee Mappings      │
└────────────────────────────────────┘
```

The frontend is a Vite-powered React single-page application. It uses a shared user context for authentication state and calls the Express API for application data. The backend exposes REST-style route groups and uses Prisma to read and write PostgreSQL records.

## Database Design

The Prisma schema is located at `server/prisma/schema.prisma`. Its main models include:

| Model | Responsibility |
|---|---|
| `User` | User identity, credentials, role, and relationships to leads and reviews |
| `UserInvitation` | Invitation token, intended role, expiry, and usage state |
| `Leads` | Customer details, lead source/type/status, ownership, approval, and follow-up data |
| `Notes` | Notes linked to a lead and the user who created them |
| `CallReview` | Call outcome, duration, rating, remarks, and follow-up actions for a lead |
| `EmailTemplate` | Reusable email names, subjects, and content |
| `EmployeeMappingSet` | A named mapping group owned by an administrator |
| `EmployeeMapping` | The team-lead-to-employee relationships inside a mapping set |

The schema also defines enums for `UserRole`, `LeadStatus`, `LeadType`, `CallType`, and `CustomerResponse`.

## API Overview

The Express application is initialized in `server/src/index.ts` and mounts these route groups:

| Base path | Responsibility |
|---|---|
| `/api/auth` | Registration, login, logout, profile, invitations, and auth-related user operations |
| `/api/leads` | Lead creation, retrieval, updates, assignment, approval, and paginated lead queries |
| `/api/users` | User-related operations |
| `/api/notes` | Notes associated with leads |
| `/api/call-reviews` | Call-review CRUD and lead-specific review history |
| `/api/chat` | In-app assistant chat endpoint |
| `/api/search` | Search operations |
| `/api/navigate` | Navigation-related operations |
| `/api/email-templates` | Email-template CRUD |
| `/api/employee-mappings` | Employee and team-lead mapping sets |
| `/health` | Basic API health check |

### Example: Paginated Lead Query

The lead-list endpoints accept query parameters such as:

```http
GET /api/leads?page=1&limit=100&search=alex&status=NEW&leadType=DIRECT_LEAD&sortBy=createdAt&sortOrder=desc
```

Supported parameters include `page`, `limit`, `search`, `status`, `leadType`, `owner`, `sortBy`, and `sortOrder`. The response includes the lead records, pagination metadata, and the applied filter values.

### Example: Call Review Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/call-reviews` | Create a call review |
| `GET` | `/api/call-reviews` | List call reviews |
| `GET` | `/api/call-reviews/:id` | Retrieve one review |
| `PUT` | `/api/call-reviews/:id` | Update a review |
| `DELETE` | `/api/call-reviews/:id` | Delete a review |
| `GET` | `/api/call-reviews/lead/:leadId` | Retrieve reviews for a lead |

## Project Structure

```text
engage365/
├── client/
│   ├── public/                  # Static frontend assets
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/             # Login interface
│   │   │   ├── common/           # Shared UI components
│   │   │   ├── crm/              # Dashboards and CRM workflows
│   │   │   └── ui/               # Reusable UI primitives
│   │   ├── contexts/             # Shared user/authentication context
│   │   ├── data/                 # Mock and seed-style frontend data
│   │   ├── hooks/                # Reusable React hooks
│   │   ├── services/             # API clients and data services
│   │   ├── App.tsx               # Application shell and role dashboards
│   │   └── main.tsx              # React entry point
│   ├── package.json
│   ├── tailwind.config.ts
│   └── vite.config.ts
│
├── server/
│   ├── prisma/
│   │   └── schema.prisma         # PostgreSQL data model
│   ├── src/
│   │   ├── config/               # Prisma configuration
│   │   ├── controller/           # Request/business controllers
│   │   ├── middleware/           # Authentication middleware
│   │   ├── routes/               # Express route definitions
│   │   ├── logger/               # Winston logger configuration
│   │   └── index.ts              # API entry point
│   ├── package.json
│   └── tsconfig.json
│
├── CALL_REVIEW_INTEGRATION.md
├── LEAD_MAPPING_SYSTEM.md
├── PAGINATION_IMPLEMENTATION.md
└── README.md
```

## Getting Started

Follow these steps to run the application locally.

### Prerequisites

- Node.js 18 or later and npm.
- A PostgreSQL database. A Neon PostgreSQL database can also be used.
- Git.

### 1. Clone the Repository

```bash
git clone https://github.com/Abir-dev/engage365.git
cd engage365
```

### 2. Configure and Start the Backend

```bash
cd server
npm install
```

Create a `server/.env` file using the variables in the [Environment Variables](#environment-variables) section. Then generate the Prisma client:

```bash
npx prisma generate
```

For a **new, empty development database**, synchronize the database schema:

```bash
npx prisma db push
```

> Only run `prisma db push` against a database you intend to initialize or update. Back up existing data and review schema changes before running it against a database that already contains important records.

Start the API in development mode:

```bash
npm run dev
```

The backend defaults to `http://localhost:5000`. Its health endpoint is available at `http://localhost:5000/health`.

### 3. Configure and Start the Frontend

Open a second terminal:

```bash
cd engage365/client
npm install
```

Create `client/.env` with the backend API URL:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the Vite development server:

```bash
npm run dev
```

The Vite configuration uses port `8080`, so open [http://localhost:8080](http://localhost:8080).

### 4. Sign In

Use an account already created in your configured database, or create one through the registration/invitation workflow enabled for your environment. Do not commit demo passwords or production credentials to the repository or README.

## Environment Variables

### Backend — `server/.env`

| Variable | Required | Description |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string used by Prisma |
| `JWT_SECRET` | Yes | Strong, private secret used to sign and verify JWTs |
| `PORT` | No | API port; defaults to `5000` |
| `CORS_ORIGIN` | Recommended | Allowed frontend origin, for example `http://localhost:8080` |

Example template:

```env
PORT=5000
DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/DATABASE?sslmode=require"
JWT_SECRET="replace-with-a-long-random-secret"
CORS_ORIGIN="http://localhost:8080"
```

### Frontend — `client/.env`

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Recommended | Base URL for the backend API, for example `http://localhost:5000/api` |

```env
VITE_API_URL=http://localhost:5000/api
```

**Important configuration detail:** the current frontend service code falls back to `http://localhost:5001/api`, while the Express server defaults to port `5000` and the Vite proxy targets port `5000`. Set `VITE_API_URL` explicitly as shown above for the default local setup, or make the backend and frontend API settings agree on another port.

Never put database passwords, JWT secrets, or other private credentials in frontend `VITE_` variables. Vite exposes those values to browser code.

## Available Scripts

### Client (`client/`)

| Command | Description |
|---|---|
| `npm run dev` | Start the Vite development server |
| `npm run build` | Create a production frontend build |
| `npm run build:dev` | Create a development-mode build |
| `npm run preview` | Preview the built frontend locally |
| `npm run lint` | Run ESLint |

### Server (`server/`)

| Command | Description |
|---|---|
| `npm run dev` | Run the TypeScript API using `ts-node` and Nodemon |
| `npm run build` | Compile TypeScript into `dist/` |
| `npm start` | Start the compiled API from `dist/index.js` |
| `npx prisma generate` | Generate the Prisma client |
| `npx prisma db push` | Synchronize the Prisma schema with the configured database |

The server's current `test` script is a placeholder and exits with a message that no tests are specified. Add automated tests before using the project in a production-critical environment.

## Deployment

The public application is available at:

- **Live application:** https://engage365.vercel.app/
- **Repository:** https://github.com/Abir-dev/engage365

The frontend is built with Vite and can be deployed to a static hosting platform such as Vercel. The Express API must also be deployed to a Node.js-compatible hosting environment and connected to a reachable PostgreSQL database.

For a production deployment:

1. Provision a PostgreSQL database and configure `DATABASE_URL` on the backend host.
2. Set a strong `JWT_SECRET` and the correct `CORS_ORIGIN` on the backend host.
3. Deploy the backend and confirm that `/health` returns `{ "status": "ok" }`.
4. Set the frontend's `VITE_API_URL` to the deployed API base URL, including `/api`.
5. Build and deploy the frontend with `npm run build`.
6. Verify login, role-specific access, lead operations, file workflows, and call-review operations against the deployed services.

The repository confirms the live frontend URL, but the backend hosting provider and its production environment settings are not specified in the source documentation. Configure those values in your hosting dashboard rather than adding them to this file.

## Security and Production Notes

- Passwords are hashed with `bcryptjs` before being stored.
- The authentication controller issues JWTs with a 12-hour expiry, and the authentication middleware validates bearer tokens and loads the associated user.
- Set `JWT_SECRET` to a strong random value in every environment. Do not rely on a development fallback or use the same weak secret across deployments.
- Keep `.env` files out of Git and rotate any credential that has been exposed publicly or shared outside its intended environment.
- **Audit route-level authorization before production.** The Express entry point mounts several route groups directly, while the authentication middleware is applied only where a route explicitly uses it. In particular, review the lead, email-template, and employee-mapping write endpoints and enforce server-side role checks.
- The lead-list route currently accepts a `userId` query parameter for scoping results. For a production multi-user system, derive the acting user from a verified JWT (`req.user`) rather than trusting an identity supplied by the browser.
- Configure one strong `JWT_SECRET` explicitly. The current source has different fallback behavior in the token-signing and token-verification code paths, so relying on defaults can cause authentication failures or insecure configuration.
- Avoid logging passwords, full authorization headers, customer contact details, or other personally identifiable information.
- Restrict CORS to the deployed frontend origin rather than allowing arbitrary origins.

## Implementation Notes

- The lead pagination implementation and call-review integration have separate technical notes in the repository.
- The chat API currently returns scaffolded placeholder responses; it is not a connection to a generative AI provider in its current form.
- The email-template module provides template storage and a frontend composition workflow. A production email provider/delivery integration should be configured and tested separately if actual sending is required.
- No automated test suite is configured in the current server package scripts.

## Author

**Abir Banerjee**  
GitHub: [@Abir-dev](https://github.com/Abir-dev)

---

<p align="center">Built to make lead management, team coordination, and customer follow-ups easier to manage in one place.</p>
