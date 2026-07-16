# Library Management System
## Comprehensive Project Documentation (V2 - Real Implementation)

**Prepared for:** Library Management System (Web Application)
**Tech Stack:** MongoDB, Express.js, React.js, Node.js (MERN)

---

## 1. Introduction & Problem Statement
Traditional library systems lack secure verification (leading to fake accounts), struggle with real-time stock synchronization, and rely on manual, error-prone math for calculating overdue fines. 

The Library Management System solves this by enforcing OTP email verification, separating "Requests" from active "Issues" to strictly control stock, and utilizing a dynamic, formula-based fine calculation engine that eliminates manual tracking.

## 2. System Objectives
1. Ensure 100% verified user accounts via OTP.
2. Maintain exact stock accuracy by preventing concurrent checkout race conditions.
3. Automate fine calculations based on customizable global intervals.
4. Provide Admins with the flexibility to manually issue books outside the standard online request flow.

---

## 3. System Architecture
The Library Management System adopts a **Client-Server Architecture** using a modern **MERN-like Stack**.

- **Presentation Layer (React Frontend)**: Runs in the browser. Built with React.js, React Router, and TailwindCSS. Communicates via REST APIs.
- **API Layer (Express)**: Exposes endpoints like `/api/auth`, `/api/books`, `/api/catalog`.
- **Middleware Layer**: 
  - `authenticateToken`: Verifies JWTs.
  - `authorizeRole`: Enforces RBAC (Role-Based Access Control).
  - `multer`: Processes file uploads (book covers).
- **Business Logic Layer**: Handles OTP generation, fine formulas, and stock validation.
- **Database Layer**: MongoDB (NoSQL) accessed via Mongoose.

---

## 4. Database Schema (MongoDB Collections)

### 1. User
- `_id`, `name`, `email`, `phone`, `password` (bcrypt hashed)
- `otp`, `otpExpiry`, `isVerified`
- `department`, `stream`, `semester`, `year`, `rollno`
- `role` (user/admin), `studentId` (auto-generated ST-XXXX)

### 2. Book
- `_id`, `title`, `author`, `bookCode` (unique)
- `stream`, `department`, `coverImage`
- `totalCopies`, `availableCopies`, `status` (Available / Out of Stock)

### 3. BorrowRequest (Queue)
- `_id`, `userEmail`, `bookId`
- `status` (Pending, Approved, Rejected)
- `requestedDuration`

### 4. Issue (Active Borrowings)
- `_id`, `source` (manual/catalog), `bookCode`, `bookId`
- `userEmail`, `userName`, `issuedOn`, `dueDate`, `returnedOn`
- `fineRate`, `fineInterval`, `manualFine`, `fineCleared`

### 5. FineSetting
- `_id`, `amount`, `interval`, `intervalCount`

---

## 5. Core Workflows & Business Rules

### 5.1 Registration & Authentication
The system uses a strict 3-step registration process to prevent spam accounts:
1. User submits basic info. System generates a 6-digit OTP via `otp-generator` and emails it via `nodemailer`.
2. User must enter the OTP within exactly 5 minutes (`otpExpiry`).
3. User completes academic profile (`rollno`, `department`).
Once verified, logins are handled via JWT tokens valid for 7 days.

### 5.2 The Borrowing Lifecycle
1. **Request**: Student clicks "Request" on the frontend. The backend checks if `availableCopies > 0` and creates a `BorrowRequest` with status `Pending`.
2. **Approval**: Admin clicks "Approve". 
   - The system double-checks stock (to prevent race conditions).
   - Decrements `availableCopies` on the Book.
   - Updates Request to `Approved`.
   - Generates a new **Issue** record tracking the specific `dueDate`.
3. **Return**: Admin clicks "Mark Returned". The system records `returnedOn` on the Issue and increments `availableCopies` on the Book.

### 5.3 Dynamic Fine Calculation
Fines are not statically saved via heavy daily cron jobs. Instead, they are calculated dynamically when requested:
```javascript
overdueDays = Math.max(0, today - dueDate)
units = Math.ceil(overdueDays / fineInterval)
Total Fine = (units * fineRate) + manualFine
```
This allows the Admin to update global fine settings (e.g., from 10 EGP/day to 20 EGP/week) and have it apply seamlessly.

---

## 6. API Endpoints Reference

### Auth (`/api/auth`)
- `POST /register`: Send OTP.
- `POST /verify-otp`: Validate account.
- `POST /complete-profile`: Save academic details.
- `POST /login`: Return JWT.

### Catalog (`/api/catalog`)
- `POST /add` (Admin): Add book + upload image.
- `GET /books`: List catalog.
- `POST /request` (User): Create pending request.
- `PUT /request/:id` (Admin): Approve/Reject request.

### Issues & Fines (`/api/books`)
- `POST /issue-manual` (Admin): Issue book without a request.
- `PUT /issues/:id/return` (Admin): Return book.
- `PUT /issues/:id/fine` (Admin): Apply extra fine.
- `PUT /issue/:id/clear-fine` (Admin): Clear debt.
- `PUT /fine-settings` (Admin): Update global fine formula.

---
*End of Documentation*
