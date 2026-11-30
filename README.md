# HostelHub Backend API

Clean, modular, and production-ready Node.js, Express, and MongoDB backend for HostelHub management system.

---

## 🚀 Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create or verify `.env` file in the root folder:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/hostelhub
JWT_SECRET=super_secret_jwt_key_hostelhub_2026
JWT_EXPIRE=7d
```

### 3. Run the Server
- Development mode (with auto-reload):
  ```bash
  npm run dev
  ```
- Production mode:
  ```bash
  npm start
  ```

---

## 📁 Project Architecture

```
hostel-backend/
├── src/
│   ├── config/
│   │   └── db.js                 # MongoDB connection
│   ├── controllers/
│   │   ├── authController.js       # Register, Login, Me
│   │   ├── studentController.js    # Student CRUD & room allocation
│   │   ├── roomController.js       # Room CRUD & auto-status calculation
│   │   ├── feeController.js        # Invoices, Payments & receipt generation
│   │   ├── complaintController.js  # Complaint submission & resolution
│   │   └── visitorController.js    # Gate check-in & check-out logs
│   ├── middleware/
│   │   ├── auth.js               # JWT verification & role authorization (Admin/Student)
│   │   └── errorHandler.js       # Global error handler with clean formatted responses
│   ├── models/
│   │   ├── User.js               # Users (Admin / Student credentials)
│   │   ├── Student.js            # Comprehensive student records
│   │   ├── Room.js               # Room inventory & bed capacity
│   │   ├── Fee.js                # Monthly fee invoices & receipts
│   │   ├── Complaint.js          # Issue ticketing & remarks
│   │   └── Visitor.js            # Security gate log
│   ├── routes/
│   │   ├── authRoutes.js         # /api/auth
│   │   ├── studentRoutes.js      # /api/students
│   │   ├── roomRoutes.js         # /api/rooms
│   │   ├── allocationRoutes.js   # /api/allocations
│   │   ├── feeRoutes.js          # /api/fees
│   │   ├── complaintRoutes.js    # /api/complaints
│   │   └── visitorRoutes.js      # /api/visitors
│   ├── utils/
│   │   └── generateToken.js      # JWT generator helper
│   └── server.js                 # Express app initialization & route registration
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## 📌 API Endpoints Overview

### 🔐 1. Authentication (`/api/auth`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public / Admin | Register admin or student user |
| `POST` | `/api/auth/login` | Public | Login with email & password, returns JWT and user role |
| `GET` | `/api/auth/me` | Private | Get profile of logged-in user |

### 🛏️ 2. Rooms (`/api/rooms`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/rooms` | Private | Get list of all rooms (filters: `status`, `floor`) |
| `GET` | `/api/rooms/:id` | Private | Single room details along with students allocated |
| `POST` | `/api/rooms` | Admin | Create a new room |
| `PUT` | `/api/rooms/:id` | Admin | Update room details |
| `DELETE` | `/api/rooms/:id` | Admin | Delete room (only if 0 occupied beds) |

### 🎓 3. Students & Room Allocation (`/api/students` & `/api/allocations`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/students` | Admin | List all students with populated room details |
| `GET` | `/api/students/:id` | Private | Get student profile |
| `POST` | `/api/students` | Admin | Create new student profile (auto updates room beds if assigned) |
| `PUT` | `/api/students/:id` | Admin | Update student profile |
| `PUT` | `/api/allocations/assign` | Admin | Assign or shift student to a room (`occupiedBeds + 1`, auto `Full`) |
| `PUT` | `/api/allocations/checkout/:studentId` | Admin | Deallocate room (`occupiedBeds - 1`, auto `Available`/`Partially Occupied`) |

### 💳 4. Fees Management (`/api/fees`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/fees` | Admin | Generate monthly invoice for student |
| `GET` | `/api/fees` | Admin | List all fee invoices (filter by `status`, `month`) |
| `GET` | `/api/fees/my-fees` | Student | Logged-in student's invoices |
| `PUT` | `/api/fees/:id/pay` | Admin | Collect fee payment, status -> `Paid`, generates `receiptNo` (e.g. `REC-123456`) |

### 🛠️ 5. Complaints (`/api/complaints`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/complaints` | Student | Lodge a complaint (auto `Pending`) |
| `GET` | `/api/complaints` | Admin | View all complaints (filters: `status`, `category`, `priority`) |
| `GET` | `/api/complaints/my-complaints` | Student | Logged-in student's complaints with warden remarks |
| `PUT` | `/api/complaints/:id/status` | Admin | Update status (`Pending` → `In Progress` → `Resolved`) + `adminRemarks` |

### 🚪 6. Security & Visitors (`/api/visitors`)
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/visitors` | Admin | Check-in visitor (`checkIn` timestamp, status: `Inside`) |
| `GET` | `/api/visitors` | Admin | View all visitor records (filter: `status`) |
| `PUT` | `/api/visitors/:id/checkout` | Admin | Check-out visitor (`checkOut` timestamp, status: `Completed`) |
