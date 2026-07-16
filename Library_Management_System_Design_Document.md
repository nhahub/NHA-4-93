# Library Management System — System Design Document

**Document Type:** System Design Documentation (Graduation Project)
**Prepared for:** Library Management System (Web Application)
**Roles Covered:** Admin, User (Member)

---

# 1. Software Architecture

## 1.1 Architecture Style

The Library Management System (LMS) adopts a **Client-Server Architecture** using a modern **MERN-like Stack (MongoDB, Express, React, Node.js)**. This style is selected because:

- It provides a clear separation between the presentation layer (React SPA) and the backend API (Node.js/Express).
- The use of JSON across the entire stack (from database to client) simplifies data parsing and transformation.
- It is highly scalable and well-suited for modern web applications.
- It supports independent development, testing, and deployment of the frontend and backend.

The backend exposes a **RESTful API** that handles authentication, business logic, and database interactions, which is consumed by the React-based frontend.

## 1.2 Logical Architecture Explanation

The system is organized into distinct functional layers:

1. **Presentation Layer (React Frontend)**
   - Runs in the user's browser.
   - Built with React.js, React Router for navigation, and TailwindCSS for styling.
   - Responsible for rendering UI (Dashboard, Catalog, Forms), capturing input, and managing local state.
   - Communicates with the backend via API endpoints using standard HTTP methods.

2. **API / Route Layer (Express Routes)**
   - Exposes REST endpoints (e.g., `/api/books`, `/api/auth/register`, `/api/catalog`).
   - Delegates incoming HTTP requests to the appropriate controllers.

3. **Middleware Layer**
   - Handles cross-cutting concerns before requests reach the controllers.
   - **`authenticateToken`**: Verifies JWT tokens to ensure the user is logged in.
   - **`authorizeRole`**: Ensures the authenticated user has the correct permissions (e.g., preventing a 'user' from accessing 'admin' endpoints).
   - **Multer**: Handles multipart form data for uploading book cover images.

4. **Business Logic Layer (Express Controllers)**
   - Contains core application rules: OTP generation and verification, borrowing eligibility, request approval workflow, fine calculation, and stock management.

5. **Data Access & Storage Layer (Mongoose & MongoDB)**
   - **Mongoose ODM**: Encapsulates database operations and enforces schema validation at the application level.
   - **MongoDB**: NoSQL document database storing collections: Users, Books, BorrowRequests, Issues, and FineSettings.

## 1.3 Components

| Component | Description |
|---|---|
| React SPA | Front-end application consumed by both Admin and User roles |
| Auth Controller | Handles 3-step registration (OTP), login, JWT issuance, profile completion |
| Book Controller | Manages manual book issues, returns, and dynamic fine calculations |
| Catalog Controller | Manages book catalog CRUD, borrow requests, and request approvals |
| MongoDB Database | Persistent NoSQL storage |

## 1.4 Component Diagram Description

The Component Diagram illustrates the following flow:

```
[Browser - React SPA]
        │  HTTPS / REST (JSON with JWT in Authorization Header)
        ▼
[Express Web Server]
        │
        ├──> [Middleware (Auth/Role/Multer)]
        │
        ├──> [Auth Controller] ────────────┐
        ├──> [Catalog Controller]          │
        └──> [Book Controller]             ├──> [Mongoose Models]
                                           │        │
                                           └────────▼
                                            [MongoDB Database]
                                            (users, books, borrowrequests,
                                             issues, finesettings)
```

- The React Client never accesses the database directly.
- The Middleware layer intercepts requests to validate JWTs.
- Controllers communicate with MongoDB via Mongoose Models.

---

# 2. Database Design

## 2.1 Collections (Entities)

The database utilizes MongoDB, a NoSQL document database. The data is organized into the following collections:

1. **User** — Represents both Admin and Student accounts, managing OTP verification and academic details.
2. **Book** — Catalog items available for borrowing.
3. **BorrowRequest** — A request made by a User to borrow a Book (Pending, Approved, Rejected).
4. **Issue** — Represents the actual physical borrowing of a book. Created when a request is approved or when manually issued by an admin. Tracks due dates and fines.
5. **FineSetting** — Global settings defining how overdue fines are calculated dynamically.

## 2.2 Schemas & Attributes

### User Collection
| Attribute | Type | Notes |
|---|---|---|
| _id | ObjectId | PK, Auto Generated |
| name | String | Required |
| email | String | Required, Unique |
| phone | String | Required (11 digits) |
| password | String | Hashed using bcrypt |
| otp | String | 6-digit OTP for verification |
| otpExpiry | Date | Expiration time for OTP (5 mins) |
| isVerified | Boolean | Default: false |
| department | String | Academic department |
| stream | String | Academic stream |
| semester | String | Current semester |
| year | String | Academic year |
| rollno | String | Actual university ID |
| isProfileCompleted | Boolean | Default: false |
| studentId | String | System generated (e.g. ST-1234ABCD) |
| role | String | Enum: ["user", "admin"], Default: "user" |

### Book Collection
| Attribute | Type | Notes |
|---|---|---|
| _id | ObjectId | PK, Auto Generated |
| title | String | Required |
| author | String | Required |
| bookCode | String | Required, Unique |
| stream | String | Relevant academic stream |
| department | String | Relevant academic department |
| coverImage | String | URL/Path to image |
| totalCopies | Number | Default: 1 |
| availableCopies | Number | Default: 1 |
| status | String | Enum: ["Available", "Out of Stock"] |

### BorrowRequest Collection
| Attribute | Type | Notes |
|---|---|---|
| _id | ObjectId | PK, Auto Generated |
| userEmail | String | Required, links to User |
| bookId | ObjectId | Ref: 'Book' |
| status | String | Enum: ["Pending", "Approved", "Rejected"] |
| requestedDuration| Number | Default: 14 days |

### Issue Collection (Active Borrowings)
| Attribute | Type | Notes |
|---|---|---|
| _id | ObjectId | PK |
| source | String | "manual" or "catalog" |
| bookCode | String | Required |
| bookId | ObjectId | Ref: 'Book' (if source=catalog) |
| title | String | Book Title |
| userEmail | String | Student's email |
| userName | String | Student's name |
| issuedOn | String | YYYY-MM-DD |
| dueDate | String | YYYY-MM-DD |
| returnedOn | String | YYYY-MM-DD or null if not returned |
| fineRate | Number | Snapshot of fine amount |
| fineInterval | String | e.g., "day", "week" |
| manualFine | Number | Admin applied extra fine |
| fineCleared | Boolean | True if admin cleared fines |

### FineSetting Collection
| Attribute | Type | Notes |
|---|---|---|
| _id | ObjectId | PK |
| amount | Number | e.g., 10 |
| interval | String | e.g., "day" |
| intervalCount | Number | e.g., 1 |

## 2.3 Relationships

Unlike relational databases, MongoDB handles relationships via references (Population) or embedding.
- **BorrowRequest → Book**: `bookId` is a direct `ObjectId` reference to the Book collection.
- **Issue → Book**: `bookId` is a reference to the Book (if borrowed via the catalog).
- **Users**: Identified in Requests and Issues primarily by `userEmail` (and `userName`/`studentId` stored redundantly in `Issue` for historical immutability).

## 2.4 ER Diagram Description

```
[User] 1 ─────────< M [BorrowRequest] >───────── 1 [Book]
  │                                                  │
  │ 1                                              1 │
  │                                                  │
  └───────────────< M [Issue] >──────────────────────┘
                         │
                  (Calculates Fines using)
                         ▼
                   [FineSetting]
```

---

# 3. UML

## 3.1 Sequence Diagrams

### 3.1.1 Sequence: OTP Registration Flow
1. User → `POST /api/auth/register` {name, email, phone, password}.
2. AuthController hashes password, generates 6-digit OTP, saves User (isVerified=false).
3. AuthController uses Nodemailer to send OTP to User's email.
4. User → `POST /api/auth/verify-otp` {email, otp}.
5. AuthController validates OTP against database and `otpExpiry`.
6. Updates User `isVerified = true`.
7. User → `POST /api/auth/complete-profile` {department, rollno, etc}.
8. Updates User `isProfileCompleted = true`.

### 3.1.2 Sequence: Borrow Request and Approval
1. User → `POST /api/catalog/request` {bookId}.
2. CatalogController checks `availableCopies > 0`. If 0, returns 400.
3. Controller creates `BorrowRequest` (status: Pending).
4. Admin → `PUT /api/catalog/request/{id}` {status: "Approved"}.
5. Controller verifies `availableCopies > 0` again (to prevent race conditions).
6. Controller decrements `availableCopies` on Book.
7. Controller creates an **Issue** document (issuedOn = today, dueDate = today + 14 days).
8. Updates `BorrowRequest` status to "Approved".

### 3.1.3 Sequence: Dynamic Fine Calculation
1. Admin views student issues.
2. The frontend fetches the `Issue` records.
3. The backend function `calculateFine` runs *in memory* (not saved to DB continuously):
   - `overdueDays = today - dueDate`
   - `units = Math.ceil(overdueDays / interval)`
   - `fine = units * fineRate + manualFine`
4. The calculated fine is presented to the Admin.

---

# 4. Data Flow

## 4.1 Context Level DFD (Level 0)

```
                 ┌───────────────────────────┐
   [Student] ───►│                           │───► [Student]
   (register,    │   Library Management     │ (OTP, JWT, catalog,
    requests)    │        System             │  request status)
                 │                           │
   [Admin] ─────►│                           │───► [Admin]
 (manage books,  └───────────────────────────┘ (stats, issues,
  approve, fines)                               fines)
```

---

# 5. UI/UX

## 5.1 Wireframe Descriptions & Main Screens

1. **Login / Register Screen** — 3-step registration (Basic Info → OTP Verification → Profile Completion).
2. **User Dashboard** — Welcome banner, quick stats, links to Browse Books and My Books.
3. **Browse Books Page (User)** — Grid of book cards showing availability status. Users can filter and request to borrow.
4. **My Books Page (User)** — Shows current borrowed books (Issues) and due dates.
5. **Admin Dashboard** — Summary cards (Total Books, Pending Requests, Active Users).
6. **Admin Books Page** — Table of catalog books. Admin can Add/Edit/Delete.
7. **Admin Requests Page** — Queue of Pending borrow requests with "Approve" and "Reject" actions.
8. **Admin Issues & Fines Page** — View active issues, mark as returned, apply manual fines, clear fines, and update global fine settings.
9. **Admin Users Page** — View registered verified users and their academic details.

---

# 6. Deployment & Integration

## 6.1 Technology Stack

| Layer | Technology |
|---|---|
| Front-end | React.js (Vite) + Tailwind CSS + React Router |
| Back-end | Node.js + Express.js |
| Database | MongoDB (managed via Mongoose) |
| Authentication | JWT (JSON Web Tokens) + bcryptjs |
| File Uploads | Multer |
| Email Service | Nodemailer |

## 6.2 Deployment Overview
- **Development:** Run via `npm run dev` (Vite) for frontend and `nodemon` for backend.
- **Environment:** Secrets (JWT Secret, MongoDB URI, Email credentials) managed via `.env` files.
- **CORS:** The backend uses the `cors` package to safely accept cross-origin requests from the React frontend running on a different port.

---

# 7. API Documentation

Base URL: `/api`
Authentication: `Authorization: Bearer <JWT>` header required for all endpoints except auth login/register. Admin-only endpoints require `role = "admin"`.

## 7.1 Authentication (`/api/auth`)
- `POST /register`: Accepts {name, email, phone, password}. Generates and sends OTP.
- `POST /verify-otp`: Validates OTP and activates account.
- `POST /complete-profile`: Accepts {department, stream, semester, rollNo}.
- `POST /login`: Returns JWT Token and user details.
- `GET /profile`: Returns logged-in user profile.
- `GET /users`: (Admin) Returns list of all verified users.

## 7.2 Catalog Management (`/api/catalog`)
- `POST /add`: (Admin) Add a new book (uses Multer for coverImage).
- `GET /books`: Get all books.
- `PUT /update/:id`: (Admin) Edit book details.
- `DELETE /delete/:id`: (Admin) Remove a book.

## 7.3 Borrow Requests (`/api/catalog`)
- `POST /request`: (User) Request a book. Creates Pending request.
- `GET /requests`: (Admin) Get all pending requests with populated user details.
- `PUT /request/:id`: (Admin) Update status ("Approved" or "Rejected"). Creates Issue on approval.

## 7.4 Issues & Fines (`/api/books`)
- `POST /issue-manual`: (Admin) Directly issue a book not in the catalog.
- `GET /issues`: (Admin) Get all issues.
- `GET /issues/student`: (User) Get issues belonging to the logged-in user.
- `PUT /issues/:id/return`: (Admin) Mark an issue as returned. Restores `availableCopies`.
- `PUT /issues/:id/fine`: (Admin) Apply manual fine.
- `PUT /issue/:id/clear-fine`: (Admin) Clear outstanding fines.
- `GET /fine-settings`: Get global fine calculation settings.
- `PUT /fine-settings`: (Admin) Update global fine settings (amount, interval) and apply to active issues.

---
*End of System Design Documentation.*
