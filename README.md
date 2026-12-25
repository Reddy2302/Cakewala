# Maison Crème Patisserie — Single-Bakery E-Commerce Platform

A complete, production-ready, luxury single-bakery e-commerce platform built with **React 19 + TypeScript + Tailwind CSS + Framer Motion + TanStack Query**, **Node.js + Express + TypeScript**, and **PostgreSQL + Prisma ORM (29 normalized models)**.

## Architecture & Documentation
- [System Architecture & Diagrams](docs/ARCHITECTURE.md)
- [Database ER Diagram (29 Models)](docs/ER_DIAGRAM.md)
- [API Documentation](docs/API_DOCUMENTATION.md)

## Windows Installation & Setup Instructions

### 1. Prerequisites
- **Node.js** 20+ (`node -v`)
- **PostgreSQL** 17+ running locally (or Docker Desktop via `docker compose up -d postgres`)

### 2. Backend & Database Setup (PowerShell)
```powershell
cd "bakery-platform\backend"
copy .env.example .env
# Edit .env with your DATABASE_URL, Razorpay, Cloudinary, and SMTP keys
npm.cmd install
.\node_modules\.bin\prisma.cmd generate
.\node_modules\.bin\prisma.cmd migrate dev --name init
npm.cmd run prisma:seed
npm.cmd run dev
```
Backend API runs at `http://localhost:4001`.

### 3. Frontend Setup (PowerShell)
```powershell
cd "bakery-platform\frontend"
npm.cmd install
npm.cmd run dev
```
Frontend Storefront runs at `http://localhost:5173`.

## Demo Credentials (from `prisma:seed`)
- **Owner / Super Admin**: `admin@maisoncreme.in` / `Admin@123456`
- **Customer**: `aria@maisoncreme.in` / `Customer@123456`

## Testing Instructions
```powershell
# Backend unit & API tests (Vitest + Supertest)
cd "bakery-platform\backend"
npm.cmd test

# Backend TypeScript build
npm.cmd run build

# Frontend production build
cd "bakery-platform\frontend"
npm.cmd run build

# Playwright End-to-End Tests (from root or bakery-platform)
npx.cmd playwright test
```

## Production Deployment
- **Frontend**: Deploy `bakery-platform/frontend` to **Vercel** (`vercel.json` SPA rewrites included).
- **Backend**: Deploy `bakery-platform/backend` to **Render** (`render.yaml` included) with managed **PostgreSQL**.
- **Backups**: Schedule daily `pg_dump` snapshots on Render/managed PostgreSQL.
