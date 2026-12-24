# ResolveDesk — AI-Assisted IT Helpdesk

ResolveDesk is a full-stack IT support and ticket management
application built using the MERN stack. It integrates Google
Gemini AI with a local troubleshooting knowledge base to assist
users with common IT problems.

## Features

- Employee, Admin and Support Engineer roles
- JWT authentication and role-based authorization
- Support ticket creation and assignment
- Ticket priority and status management
- Role-based analytics dashboard
- Real-time updates using Socket.IO
- Ticket-based conversations and comments
- Knowledge-based troubleshooting assistant
- Google Gemini AI integration
- Suggested ticket category and priority
- Automatic knowledge-base fallback when AI is unavailable
- HTTP security headers and request rate limiting
- Automated backend tests

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Authentication | JWT, bcryptjs |
| Real-Time | Socket.IO |
| Generative AI | Google Gemini API |
| Security | Helmet, express-rate-limit |
| Testing | Node.js Test Runner |
| Version Control | Git, GitHub |

## Architecture

```mermaid
flowchart TD
    A[React Frontend] --> B[Express REST API]
    B --> C[Authentication and Authorization]
    C --> D[Ticket Management]
    C --> E[Conversation System]
    C --> F[Smart Assistant]
    D --> G[(MongoDB Atlas)]
    E --> G
    F --> H[Knowledge Base]
    F --> I[Gemini AI API]
    B --> J[Socket.IO]
    J --> A
```

## User Roles

### Employee
- Create support tickets
- View personal tickets
- Communicate with support staff
- Request troubleshooting suggestions
- Close resolved tickets

### Admin
- View all support tickets
- Assign tickets to support engineers
- Monitor ticket analytics
- Participate in conversations

### Support Engineer
- View assigned tickets
- Start troubleshooting
- Update ticket status
- Communicate with employees
- Resolve tickets

## Ticket Lifecycle

Open → Assigned → In Progress → Resolved → Closed

## Project Structure

```text
ResolveDesk/
├── backend/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── services/
│   ├── tests/
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── App.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Local Installation

### Prerequisites

- Node.js 22 or a compatible supported version
- npm
- MongoDB Atlas account
- Optional Google Gemini API key

### Backend Setup

```bash
cd backend
npm ci
```

Copy `.env.example` to `.env` and configure your own
MongoDB connection and JWT secret.

Generate a strong random JWT secret locally:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Configure your Gemini API key to enable cloud AI analysis.

Start the backend:

```bash
node server.js
```

Backend URL: http://localhost:5000

### Frontend Setup

In a separate terminal:

```bash
cd frontend
npm ci
npm run dev
```

Frontend URL: http://localhost:5173

## Account Setup

Register an employee using the application's registration form.

Admin and engineer accounts must be provisioned by a trusted
developer using the backend staff creation script.

No privileged account passwords are included in this repository.

## API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| POST | /api/auth/register | Employee registration |
| POST | /api/auth/login | User login |
| GET | /api/auth/me | Current user |
| GET | /api/tickets | List accessible tickets |
| POST | /api/tickets | Create ticket |
| GET | /api/tickets/engineers | List engineers |
| PATCH | /api/tickets/:id/assign | Assign ticket |
| PATCH | /api/tickets/:id/status | Update status |
| GET | /api/analytics | Ticket analytics |
| GET | /api/comments/:ticketId | Get comments |
| POST | /api/comments/:ticketId | Add comment |
| POST | /api/assistant/suggest | Troubleshooting suggestions |

## Automated Testing

Keep the backend server running, then execute:

```bash
cd backend
npm test
```

The authenticated test additionally requires TEST_EMAIL and
TEST_PASSWORD environment variables for a valid employee account.

Latest local test result:

- Total tests: 13
- Passed: 13
- Failed: 0
- Skipped: 0

## Production Build

```bash
cd frontend
npm run build
```

The frontend production build has been verified successfully.

## Security and Privacy

- Password hashing using bcryptjs
- JWT-based API and Socket.IO authentication
- Role-based authorization
- Request rate limiting
- HTTP security headers
- Request body size validation
- Server-side API key storage
- Optional consent-based cloud AI analysis

Never commit actual .env files, database credentials,
JWT secrets or API keys.

AI suggestions must be reviewed before applying them.
Use non-sensitive demonstration data with the Gemini free tier.

## Current Project Status

Core features have been tested locally.
Production deployment, distributed rate limiting, and
complete end-to-end security testing remain future work.

## Future Improvements

- Docker containerization
- CI/CD automation
- AWS cloud deployment
- SLA tracking
- Advanced reporting
- Email notifications
- Expanded automated test coverage

## Developer

Dinesh Kumar
MCA Graduate | Full Stack Development