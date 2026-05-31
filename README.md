# XWZ Parking Management System

A full-stack car parking management system for XWZ LTD, Kigali Rwanda.

## Tech Stack

**Backend:** Node.js · Express · PostgreSQL · JWT · Swagger UI · Winston  
**Frontend:** React · Vite · Tailwind CSS v4 · React Router · Axios

---

## Quick Start

### 1. Database Setup (PostgreSQL)

```sql
CREATE DATABASE xwz_parking;
```

### 2. Backend Setup

```bash
cd backend
npm install

# Copy and configure environment
cp .env.example .env
# Edit .env with your PostgreSQL credentials

# Run migrations
npm run db:migrate

# Seed demo data
npm run db:seed

# Start server
npm run dev
```

Backend runs at: http://localhost:5000  
Swagger API Docs: http://localhost:5000/api/docs

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at: http://localhost:3000

---

## Demo Credentials

| Role      | Email                        | Password       |
|-----------|------------------------------|----------------|
| Admin     | admin@xwzparking.rw          | Admin@1234     |
| Attendant | attendant@xwzparking.rw      | Attendant@1234 |

---

## Features

### Authentication
- JWT-based authentication
- Role-based access control (Admin / Attendant)
- Secure password hashing with bcrypt

### Parking Management
- Register parking locations with code, name, spaces, location, fee/hr
- View available spaces in real-time
- Admin: create, update, deactivate parkings

### Car Entry & Exit
- Register car entry → auto-generate ticket
- Process car exit → auto-calculate bill
- Ticket shows: plate, parking, entry time, fee/hr
- Bill shows: duration, total charged amount

### Reports
- Outgoing cars report with total revenue between date range
- Entered cars report between date range
- Dashboard with live statistics

### Security
- Helmet.js for HTTP security headers
- CORS configured for frontend origin
- Rate limiting (200 req/15min, 20 auth req/15min)
- Input validation with express-validator
- SQL injection prevention via parameterized queries

---

## API Endpoints

| Method | Endpoint                        | Auth     | Description              |
|--------|---------------------------------|----------|--------------------------|
| POST   | /api/auth/register              | Public   | Register user            |
| POST   | /api/auth/login                 | Public   | Login                    |
| GET    | /api/auth/profile               | Any      | Get profile              |
| GET    | /api/users                      | Admin    | List users               |
| PUT    | /api/users/:id                  | Admin    | Update user              |
| GET    | /api/parkings                   | Any      | List parkings            |
| POST   | /api/parkings                   | Admin    | Create parking           |
| PUT    | /api/parkings/:id               | Admin    | Update parking           |
| POST   | /api/entries                    | Any      | Register car entry       |
| GET    | /api/entries                    | Any      | List entries             |
| GET    | /api/entries/ticket/:ticket     | Any      | Get by ticket            |
| PUT    | /api/entries/exit/:ticket       | Any      | Process exit             |
| GET    | /api/reports/dashboard          | Any      | Dashboard stats          |
| GET    | /api/reports/outgoing           | Any      | Outgoing report          |
| GET    | /api/reports/entered            | Any      | Entered cars report      |

Full documentation: http://localhost:5000/api/docs
