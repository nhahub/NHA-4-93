# Library Management System
## Requirements Gathering & System Analysis Report

**Document Type:** Software Requirements Specification & System Analysis Document
**Project Type:** Graduation Project — Web Application
**Prepared by:** Business & Systems Analysis Team

---

## Table of Contents

**PART A — Requirements Gathering**
1. Stakeholder Analysis
2. Stakeholder Needs
3. User Personas
4. User Stories
5. Complete Use Cases with Descriptions
6. Functional Requirements
7. Non-Functional Requirements
8. Business Rules
9. Assumptions
10. Constraints

**PART B — System Analysis**
11. Problem Statement
12. Objectives
13. Detailed System Features
14. Actors
15. Functional Analysis
16. Non-Functional Analysis

---

# PART A — REQUIREMENTS GATHERING

## 1. Stakeholder Analysis

Stakeholder analysis identifies all parties who have an interest in, influence over, or are affected by the Library Management System (LMS).

| Stakeholder | Category | Role/Interest | Level of Influence | Level of Interest |
|---|---|---|---|---|
| Library Administrator | Primary/Internal | Manages the book catalog, processes borrowing requests, monitors borrowed items, calculates fines, and manages user accounts | High | High |
| Library Member (User) | Primary/External | Browses, searches, and borrows books; verifies email via OTP; tracks personal borrowing history | Medium | High |
| Library Owner / Institution Management | Secondary/Internal | Sponsors the project, expects operational efficiency, reporting, and accountability | High | Medium |
| Project Supervisor / Academic Evaluator | Secondary/External | Evaluates the project against academic and technical standards | Medium | High |

---

## 2. Stakeholder Needs

| Stakeholder | Needs |
|---|---|
| Admin | A reliable way to add, update, and remove books; a clear queue of pending borrowing requests to accept or reject; visibility into which books are currently borrowed (Issues) and by whom; dynamic fine calculations for overdue books; the ability to manually issue books not in the catalog; and user account management. |
| User (Member) | Easy registration with email verification (OTP) to prevent fake accounts; an intuitive way to browse the catalog; complete book details; a simple request submission process; transparency into the status of their requests and their active borrowings. |

---

## 3. User Personas

### Persona 1: The Administrator
- **Name:** Mona Al-Sayed
- **Role:** Library Administrator
- **Technical Proficiency:** Moderate
- **Goals:** Keep catalog accurate, process requests quickly, track due dates, enforce fines dynamically, and maintain an orderly user base.
- **Frustrations:** Manual fine tracking is error-prone; paper logs for manual issues get lost.

### Persona 2: The Student Member
- **Name:** Youssef Mahmoud
- **Role:** University Student
- **Technical Proficiency:** High
- **Goals:** Quickly check if a book is available, borrow online, track request status, and know exactly when to return a book to avoid fines.
- **Frustrations:** Fake accounts reserving books; not knowing fine policies.

---

## 4. User Stories

### Admin User Stories
1. As an Admin, I want to add new books (with cover images) to the catalog so members can discover them.
2. As an Admin, I want to view a list of pending borrowing requests to approve or reject them.
3. As an Admin, I want an approved request to automatically create an active "Issue" and decrement available stock.
4. As an Admin, I want to manually issue a book to a student even if they didn't request it online.
5. As an Admin, I want the system to dynamically calculate fines for overdue books based on intervals I set (e.g., daily or weekly).
6. As an Admin, I want to apply manual fines or clear fines for specific issues.

### User (Member) User Stories
1. As a User, I want to register and verify my email using a 6-digit OTP so my account is secure.
2. As a User, I want to complete my academic profile (department, roll number) after verifying my email.
3. As a User, I want to log in securely using JWT tokens.
4. As a User, I want to browse the book catalog and submit a borrowing request for available books.
5. As a User, I want to view my active borrowed books and their due dates.

---

## 5. Complete Use Cases with Descriptions

### UC-01: User Registration & OTP Verification
- **Actor:** User
- **Description:** A new visitor registers and verifies their email.
- **Main Flow:**
  1. Visitor enters name, email, phone, and password.
  2. System creates an unverified account and emails a 6-digit OTP.
  3. Visitor enters the OTP within 5 minutes.
  4. System verifies the account.
  5. Visitor completes their profile (department, stream, semester, rollno).

### UC-02: User/Admin Login
- **Actor:** User, Admin
- **Description:** Authenticates to access the system.
- **Main Flow:**
  1. Actor enters email and password.
  2. System validates credentials and issues a JWT token valid for 7 days.
  3. System grants access to role-specific routes.

### UC-03: Manage Books
- **Actor:** Admin
- **Description:** Admin adds, updates, or removes books. Includes uploading cover images using Multer.

### UC-04: Submit Borrowing Request
- **Actor:** User
- **Description:** User requests to borrow a book.
- **Preconditions:** Book has `availableCopies > 0`. User does not already have a pending request or active issue for this book.
- **Main Flow:** System creates a BorrowRequest with status "Pending".

### UC-05: Process Borrowing Request
- **Actor:** Admin
- **Description:** Admin approves or rejects a request.
- **Main Flow (Approve):**
  1. Admin selects "Approve".
  2. System verifies `availableCopies > 0` (prevents race conditions).
  3. System decrements `availableCopies`.
  4. System updates request to "Approved".
  5. System creates a new `Issue` document tracking the borrow date and due date.

### UC-06: Manage Fines & Returns
- **Actor:** Admin
- **Description:** Admin processes returned books and manages fines.
- **Main Flow:**
  1. Admin views active Issues. System dynamically calculates any overdue fines.
  2. Admin can apply a manual fine or clear existing fines.
  3. Admin marks book as Returned. System records the return date and increments `availableCopies` in the catalog.

---

## 6. Functional Requirements

| ID | Requirement | Related Actor |
|---|---|---|
| FR-01 | The system shall require email verification via a 5-minute OTP during registration. | User |
| FR-02 | The system shall require students to complete their academic profile (roll number, department) before full access. | User |
| FR-03 | The system shall authenticate users via JWT tokens stored client-side. | User, Admin |
| FR-04 | The system shall allow the Admin to upload book cover images. | Admin |
| FR-05 | The system shall prevent a User from requesting a book if `availableCopies` is 0. | System |
| FR-06 | The system shall automatically create an "Issue" record and decrement stock when an Admin approves a request. | System |
| FR-07 | The system shall allow the Admin to manually issue books directly to a student's email/roll number. | Admin |
| FR-08 | The system shall dynamically calculate fines based on `fineRate`, `fineInterval`, and `fineIntervalCount`. | System |
| FR-09 | The system shall allow the Admin to update global fine settings which automatically apply to active issues. | Admin |

---

## 7. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-01 | Security | API routes must be protected by middleware verifying JWT tokens and user roles (RBAC). Passwords must be hashed using bcrypt. |
| NFR-02 | Performance | Dynamic fine calculations must be performed in memory during API requests to avoid heavy database cron jobs. |
| NFR-03 | Reliability | Book stock updates and Issue creation must be handled safely to avoid race conditions. |
| NFR-04 | Compatibility | The frontend must be a React Single Page Application (SPA) communicating via REST APIs. |

---

## 8. Business Rules

1. **OTP Expiry:** The verification OTP is strictly valid for only 5 minutes.
2. **Stock Prevention:** A request cannot be approved if the book stock has reached 0 between the time of request and approval.
3. **Fine Calculation Logic:** Fines are calculated dynamically: `Math.ceil(overdueDays / fineInterval) * fineRate`.
4. **Issue Lifecycle:** A book is only considered borrowed when an `Issue` is created. A `BorrowRequest` is merely a queue.
5. **Return Logic:** Returning an issued book halts fine accumulation and restores the book's catalog stock by 1.

---

## 9. Assumptions & Constraints
1. **Assumption:** Users have valid email addresses to receive OTPs via Nodemailer.
2. **Constraint:** The backend is built on Node.js/Express and uses MongoDB (Mongoose) for NoSQL data storage. No SQL databases are used.
3. **Constraint:** The frontend and backend run on different ports, requiring CORS configuration.

---

# PART B — SYSTEM ANALYSIS

## 11. Problem Statement

Traditional library systems lack secure verification (leading to fake accounts), struggle with real-time stock synchronization, and rely on manual, error-prone math for calculating overdue fines. 

The Library Management System solves this by enforcing OTP email verification, separating "Requests" from active "Issues" to strictly control stock, and utilizing a dynamic, formula-based fine calculation engine that eliminates manual tracking.

## 12. Objectives

1. Ensure 100% verified user accounts via OTP.
2. Maintain exact stock accuracy by preventing concurrent checkout race conditions.
3. Automate fine calculations based on customizable global intervals.
4. Provide Admins with the flexibility to manually issue books outside the standard online request flow.

## 13. Detailed System Features

### 13.1 Authentication & Security
- 3-Step Registration: Basic Info → OTP Verification → Academic Profile.
- JWT-based stateless authentication.
- Role-based API middleware (`authorizeRole`).

### 13.2 Catalog & Request Workflow
- Image uploads via Multer.
- Real-time stock blocking.
- Separation of `BorrowRequest` (the queue) and `Issue` (the active borrow state).

### 13.3 Fines & Returns
- Dynamic calculation using `overdueDays` and `fineInterval`.
- Admin overrides (Manual Fines, Clear Fines).
- Global Fine Settings applied retroactively to active issues.

---
*End of Report*
