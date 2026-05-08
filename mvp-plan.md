# MVP Plan: ReportWriter AI — SaaS Demo

## Description
A focused SaaS demo with user auth, Stripe subscription billing, AI-powered report generation, and a rich text editor — mirroring the exact ReportWriter AI platform architecture.

## Tech Stack
- **frontend**: React + Vite + Tailwind CSS
- **backend**: Node.js + Express
- **database**: SQLite (better-sqlite3)
- **testing**: Playwright

## Features
1. User authentication with JWT and role-based access (admin / subscriber / free)
2. Stripe subscription integration — checkout session, plan gating, and webhook handling for payment events
3. AI-powered report generation with streaming response via OpenAI-compatible API
4. Rich text editor with bold/italic/heading formatting, word count, and basic spellcheck
5. Subscription dashboard showing plan status, usage quota, and billing portal link

## Pages
- Login
- Dashboard
- Report Editor
- Billing

## API Endpoints
- POST /api/auth/register
- POST /api/auth/login
- GET /api/user/me
- GET /api/subscription/status
- POST /api/subscription/create-checkout
- POST /api/subscription/billing-portal
- POST /api/webhooks/stripe
- POST /api/reports/generate
- GET /api/reports
- GET /api/reports/:id
- PUT /api/reports/:id

## Data Models
### User
Fields: id, email, passwordHash, role, stripeCustomerId, createdAt

### Subscription
Fields: id, userId, stripeSubscriptionId, plan, status, currentPeriodEnd, createdAt

### Report
Fields: id, userId, title, content, generatedAt, createdAt, updatedAt
