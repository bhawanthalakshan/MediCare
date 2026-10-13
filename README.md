# MediCare — Online Medical Appointment Booking & Management System

> **Your Health, Your Time, Your Care.**

MediCare is a full-stack MERN web application that provides a secure, accessible, and multilingual platform for managing medical appointments in Sri Lanka. It enables Patients to discover doctors, book visits, and track appointment history; Doctors to manage their clinical schedule and patient visit queue; and Administrators to oversee all platform activity.

---

## Problem Statement

Traditional outpatient appointment systems suffer from:
- Long waiting queues and double-booking errors
- No real-time slot visibility for patients
- Language barriers for Sinhala and Tamil speaking users
- Lack of centralized appointment tracking for administrators

MediCare resolves these with an integrated digital platform.

---

## Key Features

### Patient
- Register, Login, and manage personal health profile
- Search doctors by name or specialization
- View doctor qualifications, experience, and availability
- Book available time slots (with unique appointment reference codes)
- View upcoming and past appointments
- Cancel or reschedule appointments
- Receive in-app notifications for status updates

### Doctor
- Login and maintain professional credentials profile
- Define working dates and available time slots
- Review incoming appointment requests
- Confirm, reject, or mark appointments as completed
- Receive in-app notifications for new bookings

### Administrator
- Full user registry management (patients, doctors)
- Register new doctor accounts with specializations
- Manage medical department specializations (CRUD)
- Platform-wide appointment audit with status filtering
- System analytics and status breakdown reports
- Dashboard with real-time platform metrics

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js (Vite), React Router, Lucide Icons |
| Localization | i18next, react-i18next, Browser Language Detector |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose ODM |
| Authentication | JWT (JSON Web Tokens), bcrypt password hashing |
| Styling | Vanilla CSS (CSS custom properties design system) |

---

## Multilingual Support

MediCare supports **3 languages** targeting Sri Lanka:

| Language | Code | Coverage |
|----------|------|----------|
| English | `en` | Full UI, forms, notifications, statuses |
| Sinhala  | `si` | Full UI, forms, notifications, statuses |
| Tamil    | `ta` | Full UI, forms, notifications, statuses |

- Language persists via `localStorage` across sessions
- HTML `lang` attribute updates dynamically
- Google Fonts: **Inter** (English), **Noto Sans Sinhala**, **Noto Sans Tamil**

---

## Project Structure

```
MediCare/
├── server/                     # Express.js Backend API
│   ├── config/db.js            # MongoDB connection (with memory fallback)
│   ├── models/                 # Mongoose schemas
│   ├── controllers/            # Business logic
│   ├── routes/                 # REST API routes
│   ├── middleware/             # Auth, RBAC, error handling
│   ├── services/               # Notification service
│   ├── utils/                  # JWT generator, ref generator, validators
│   ├── seed.js                 # Demo data seeder
│   └── server.js               # Express server entry
│
└── client/                     # React.js Frontend
    └── src/
        ├── components/         # Shared UI components
        ├── pages/
        │   ├── public/         # Home, About, Doctors, Login, Register
        │   ├── patient/        # Patient portal pages
        │   ├── doctor/         # Doctor portal pages
        │   └── admin/          # Admin portal pages
        ├── context/            # AuthContext (React state)
        ├── services/api.js     # Axios client with JWT interceptor
        ├── i18n/               # Localization (EN, SI, TA)
        ├── App.jsx             # Router & route protection
        └── main.jsx            # React entry point
```

---

## Installation & Setup

### Prerequisites
- Node.js v18+
- MongoDB (local or Atlas) — optional, falls back to in-memory server

### 1. Clone the repository

```bash
git clone <repo-url>
cd MediCare
```

### 2. Install server dependencies

```bash
cd server
npm install
```

### 3. Configure environment variables

Create `server/.env`:

```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://127.0.0.1:27017/medicare
JWT_SECRET=your_secure_jwt_secret_here
CLIENT_URL=http://localhost:5173
```

### 4. Seed the database with demo data

```bash
cd server
npm run seed
```

### 5. Start the backend server

```bash
npm run dev
```

Server runs at: `http://localhost:5000`

### 6. Install client dependencies

```bash
cd ../client
npm install
```

### 7. Start the frontend

```bash
npm run dev
```

Frontend runs at: `http://localhost:5173`

---

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `5000` |
| `NODE_ENV` | Environment mode | `development` |
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017/medicare` |
| `JWT_SECRET` | JWT signing secret (change in production!) | — |
| `CLIENT_URL` | React frontend origin for CORS | `http://localhost:5173` |

---

## API Endpoints Overview

### Authentication
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/auth/register` | Public |
| POST | `/api/auth/login` | Public |
| POST | `/api/auth/logout` | Protected |
| GET | `/api/auth/me` | Protected |

### Doctors
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/doctors` | Public (`?search=&specialization=`) |
| GET | `/api/doctors/:id` | Public |
| PUT | `/api/doctors/profile` | Doctor |
| GET | `/api/doctors/:id/availability` | Public |

### Appointments
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/appointments` | Patient |
| GET | `/api/appointments/my` | Patient / Doctor |
| PATCH | `/api/appointments/:id/status` | Patient (cancel) / Doctor |
| POST | `/api/appointments/:id/reschedule` | Patient / Doctor |

### Availability (Doctor)
| Method | Endpoint | Access |
|--------|----------|--------|
| POST | `/api/availability` | Doctor |
| GET | `/api/availability/:doctorId` | Public |
| DELETE | `/api/availability/:id` | Doctor |

### Admin
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/admin/dashboard` | Admin |
| GET | `/api/admin/users` | Admin |
| GET | `/api/admin/patients` | Admin |
| GET | `/api/admin/doctors` | Admin |
| POST | `/api/admin/doctors` | Admin |
| GET | `/api/admin/appointments` | Admin |
| GET | `/api/admin/reports` | Admin |
| CRUD | `/api/specializations` | Public (GET) / Admin (POST, PUT, DELETE) |

### Notifications
| Method | Endpoint | Access |
|--------|----------|--------|
| GET | `/api/notifications` | Protected |
| PATCH | `/api/notifications/:id/read` | Protected |
| PATCH | `/api/notifications/read-all` | Protected |

---

## Database Collections

| Collection | Key Fields |
|-----------|-----------|
| `users` | name, email, password (hashed), role, phone |
| `patients` | userId (ref), dateOfBirth, gender, address |
| `doctors` | userId (ref), specializationId (ref), qualification, experience, bio, licenseNumber |
| `specializations` | name, description |
| `availabilities` | doctorId (ref), date, startTime, endTime, isAvailable |
| `appointments` | appointmentReference, patientId, doctorId, date, time, reason, status |
| `notifications` | userId (ref), type, message, isRead |

### Appointment Status Flow

```
Pending → Confirmed → Completed
Pending → Rejected
Pending → Cancelled
Confirmed → Cancelled
```

---

## Development Testing Accounts & Administration

> 🔒 **Security Notice:** The public login interface does not display demo credentials or quick-fill buttons. All credentials must be manually entered or provisioned securely. Demo accounts below are exclusively available when running the local development database seeder (`seed.js` or in-memory fallback) and are never exposed in production builds or public UI components.

| Role | Email | Password | Intended Test Usage |
|------|-------|----------|---------------------|
| Administrator | `admin@medicare.lk` | `admin123` | Platform oversight, doctor provisioning, metrics |
| Doctor | `nadeesha@medicare.lk` | `doctor123` | Appointment schedule management & patient consultations |
| Doctor | `kusal@medicare.lk` | `doctor123` | Pediatric clinical schedule & reviews |
| Patient | `amal@gmail.com` | `patient123` | Specialist discovery, slot booking, profile review |
| Patient | `sunethra@gmail.com` | `patient123` | Appointment booking & notification tracking |

### Secure Administrator Provisioning
For production or persistent environments, administrator accounts must be provisioned via the secure CLI bootstrap script rather than seeded defaults:

```powershell
$env:BOOTSTRAP_ADMIN_EMAIL="admin@medicare.lk"
$env:BOOTSTRAP_ADMIN_PASSWORD="YourStrongUniquePassword123!"
npm run bootstrap:admin
```


---

## Security Architecture & Hardening

MediCare features comprehensive defense-in-depth protections implemented across all layers:

1. **Strict Role-Based Access Control (RBAC)**:
   - **Public Registration**: Strictly restricted to creating `patient` accounts. Public role escalation attempts (requesting `admin` or `doctor`) are rejected with `403 Forbidden`.
   - **Doctor Provisioning**: Doctor accounts can only be created via the authenticated administrator endpoint (`POST /api/admin/doctors`).
   - **Admin Bootstrap**: Secure CLI script (`npm run bootstrap:admin`) provisions the initial administrator safely without exposing unauthenticated endpoints.
   - **Resource Ownership**: Enforced on all appointment, profile, and notification endpoints. Patients cannot read or alter other patients' medical appointments; doctors can only access their assigned patients and consultations.

2. **JWT & Session Security**:
   - Short, configurable session lifetimes (`JWT_EXPIRES_IN`, default 24h, replacing insecure 30-day tokens).
   - Predictable fallback secrets removed; startup strictly halted if `JWT_SECRET` is missing or insecure (< 32 characters in production).
   - In-memory token revocation blacklist on logout (`POST /api/auth/logout`) and secure HttpOnly cookie support.
   - Live database role verification on protected requests to guarantee immediate revocation if permissions change.

3. **Database Integrity & Concurrency Control**:
   - Concurrency-safe MongoDB unique partial index on active appointment slots:
     `{ doctorId: 1, date: 1, time: 1 }` filtered by `{ status: { $in: ['pending', 'confirmed'] } }`.
   - Guaranteed prevention of double-booking under race conditions, with graceful `409 Conflict` responses.
   - Cancelled or rejected appointments automatically release the slot at the database level.
   - Doctor availability verification before booking or rescheduling.
   - State machine transition enforcement preventing illegal status transitions from terminal states (`completed`, `cancelled`, `rejected`).

4. **Application Security & Privacy**:
   - **Helmet**: Industry-standard HTTP security headers.
   - **Rate Limiting**: Dedicated rate limiters on authentication (`authLimiter`, 25 req/15 min) and API endpoints (`apiLimiter`, 150 req/15 min).
   - **CORS Allowlisting**: Strict origin enforcement based on `CLIENT_URL`.
   - **Privacy Protection**: Doctor public directory strips sensitive fields (licenseNumber, email, phone). Medical appointment reasons and patient contact details restricted strictly to authorized participants.
   - **Input Validation & Sanitization**: Comprehensive validation with `express-validator`, ObjectId validation, strict date/time regex, and escaped regular expressions for search queries.
   - **Production Fail-Safe**: Startup halted if production MongoDB is unreachable; ephemeral in-memory database fallback strictly barred in production.

---

## Automated Testing

MediCare includes an automated integration and regression test suite covering all critical security and functional workflows:

```bash
cd server
npm test
```

### Test Coverage (16 Core Scenarios):
1. Public registration cannot create administrator or doctor accounts.
2. Missing or insecure production JWT configuration prevents unsafe startup.
3. Invalid, expired, or revoked sessions are rejected with 401.
4. Unauthenticated users cannot access protected endpoints.
5. Patient cannot read or modify another patient's appointment records.
6. Patient can cancel only their own eligible appointments (terminal states protected).
7. Doctor cannot read or modify unrelated doctors' appointments.
8. Doctor can perform only permitted status transitions on assigned appointments.
9. Unauthorized users cannot reschedule someone else's appointment.
10. Public doctor APIs do not reveal private email, phone, or license numbers.
11. Users cannot read or mark another user's notifications as read.
12. Double-booking is prevented under concurrent requests (unique partial index & 409).
13. Invalid dates, past dates, malformed ObjectIds, and bad inputs are rejected.
14. Ordinary users cannot access administrator endpoints (403).
15. Security headers (Helmet) and health check operate correctly.
16. Multilingual lifecycle and end-to-end appointment workflows function cleanly.


---

## Future Enhancements

These features are intentionally excluded from v1.0 scope:

- [ ] Online payment integration (Stripe, PayHere)
- [ ] Video consultation (WebRTC / Zoom SDK)
- [ ] E-prescription generation (PDF export)
- [ ] Pharmacy & medication management
- [ ] Laboratory test ordering and result tracking
- [ ] Health insurance processing
- [ ] Ambulance dispatch integration
- [ ] Email/SMS notification delivery (Twilio, SendGrid)
- [ ] Patient medical records (EHR/EMR)

---

## Known Limitations (v1.0)

- Profile image upload is via URL only (no file upload/CDN in v1.0)
- In-memory MongoDB fallback does not persist data between server restarts
- Language switching on the login page doesn't preserve selection into the post-login redirect (minor UX gap)

---

## Team

University Software Engineering Group Project — developed as a complete, production-style MERN healthcare appointment booking and management system.

---

## License

This is a university academic project. Not intended for production medical use.
