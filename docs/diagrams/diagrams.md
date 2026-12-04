# Leave Nest: Staff Leave Management System - Diagrams

Final version, December 2026. The diagrams are written in Mermaid, so they render automatically on GitHub. PNG copies are in this folder.

---

## 1. Use Case Diagram

```mermaid
flowchart LR
    R([Company Registrant])
    E([Employee])
    M([Manager])
    A([Admin])
    EM([Email service])
    PAY([Demo payment step])

    subgraph SYS[Leave Nest]
        UC0(Register company and choose plan)
        UC1(Login / Logout)
        UC1b(Change password at first login)
        UC2(Apply for leave)
        UC3(View leave balance)
        UC4(View leave history)
        UC5(Cancel pending request)
        UC6(Change password / edit own details)
        UC7(View team pending requests)
        UC8(Approve / reject request)
        UC9(Manage employees and invitations)
        UC10(Manage departments)
        UC11(Manage leave types)
        UC12(View all requests and reports)
        UC13(Send email notification)
        UC14(View email outbox)
        UC15(View notifications)
        UC16(Post announcement)
        UC17(View holidays)
        UC18(Export report as PDF)
        UC19(View billing, change plan, see invoices)
    end

    R --> UC0
    E --> UC1
    E --> UC2
    E --> UC3
    E --> UC4
    E --> UC5
    E --> UC6
    E --> UC15
    E --> UC17

    M --> UC1
    M --> UC2
    M --> UC7
    M --> UC8
    M --> UC15
    M --> UC16
    M --> UC14

    A --> UC1
    A --> UC9
    A --> UC10
    A --> UC11
    A --> UC12
    A --> UC14
    A --> UC16
    A --> UC18
    A --> UC19

    UC0 -.->|includes| UC13
    UC9 -.->|includes| UC13
    UC2 -.->|includes| UC13
    UC8 -.->|includes| UC13
    UC1 -.->|extends| UC1b
    UC0 -.->|includes| PAY
    UC19 -.->|includes| PAY
    UC13 --- EM
```

---

## 2. Entity Relationship (ER) Diagram

```mermaid
erDiagram
  COMPANIES ||--o{ USERS : has
  COMPANIES ||--o{ DEPARTMENTS : has
  COMPANIES ||--o{ LEAVE_TYPES : defines
  COMPANIES ||--o{ LEAVE_REQUESTS : owns
  COMPANIES ||--o{ NOTIFICATIONS : owns
  COMPANIES ||--o{ ANNOUNCEMENTS : owns
  COMPANIES ||--o{ EMAIL_LOG : owns
  COMPANIES ||--o{ PAYMENTS : pays
  USERS ||--o{ USERS : manages
  USERS ||--o{ LEAVE_REQUESTS : submits
  USERS ||--o{ NOTIFICATIONS : receives
  USERS ||--o{ ANNOUNCEMENTS : posts
  COMPANIES { int id PK string name string plan date plan_ends_at }
  USERS { int id PK int company_id FK string email string role int manager_id FK }
  LEAVE_REQUESTS { int id PK int company_id FK int user_id FK string leave_type date start_date decimal days string status }
  PAYMENTS { int id PK int company_id FK string plan int amount string invoice_no }
  DEPARTMENTS { int id PK int company_id FK string name }
  LEAVE_TYPES { int id PK int company_id FK string name int days }
  NOTIFICATIONS { int id PK int user_id FK string title bool is_read }
  ANNOUNCEMENTS { int id PK int author_id FK string title }
  EMAIL_LOG { int id PK int company_id FK string to_email string subject }
```

### Tables (9)

- **companies**: one row per tenant, with the plan and the date the plan ends. Every other table is linked to a company, so one company never sees another's data.
- **users**: admin, manager and employee accounts (hashed password, role, manager, status).
- **departments** and **leave_types**: company settings. Plan limits apply to both.
- **leave_requests**: each request, its dates, days, status and manager comment.
- **notifications**: in-app bell messages for a user.
- **announcements**: posts by a manager or admin (Plus and Premium).
- **email_log**: every email sent, shown on the Email Outbox page.
- **payments**: demo payments with invoice number (method and last four digits only).

---

## 3. Software Architecture Diagram

```mermaid
flowchart TB
    subgraph CLIENT[Presentation tier: Browser]
        UI[React 19 + Vite SPA<br/>React Router, Context API<br/>Hosted on Hostinger public_html]
    end

    subgraph SERVER[Application tier: Node.js + Express 5 REST API on Vercel]
        MW[Middleware<br/>Helmet, CORS, rate limit, JWT auth, role check, company scope, plan check]
        RT[Route modules<br/>auth, users, leaves, departments, leave types,<br/>announcements, notifications, billing, reports]
        HP[Helpers<br/>plans.js limits and locks, email, validation]
        MW --> RT --> HP
    end

    subgraph DATA[Data tier]
        DB[(MySQL on Hostinger<br/>9 tables, mysql2 pool)]
    end

    EXT[Email service<br/>Nodemailer + Gmail SMTP]

    UI -- "HTTPS, JSON, JWT" --> MW
    HP -- "parameterised SQL" --> DB
    HP -- "send email" --> EXT
```

| Component | Responsibility |
|---|---|
| React front end | Pages, forms, client-side validation, calls the API with the JWT |
| Express API | Authentication, role checks, plan limits and locks, validation, business logic |
| MySQL | Storage, constraints and relationships |
| Email service | Invitation, leave request and decision emails |

---

## 4. Leave Request Flow

```mermaid
sequenceDiagram
    actor Emp as Employee
    participant UI as React UI
    participant API as Express API
    participant DB as MySQL
    actor Mgr as Manager

    Emp->>UI: Fill and submit leave form
    UI->>API: Submit leave request (JWT)
    API->>DB: Check balance and overlapping dates
    DB-->>API: OK
    API->>DB: Insert request (status = pending)
    API-->>Mgr: Email and in-app notification
    API-->>UI: 201 Created
    Mgr->>UI: Open pending requests
    Mgr->>UI: Approve or reject with comment
    UI->>API: Send decision
    API->>DB: Update status and balance
    API-->>Emp: Email and in-app notification
    API-->>UI: 200 OK
```

---

## 5. Company Onboarding Flow (with plan and payment)

```mermaid
sequenceDiagram
    actor Reg as Company registrant
    participant UI as React UI
    participant API as Express API
    participant DB as MySQL
    participant Mail as Email service
    actor Adm as Admin / Manager

    Reg->>UI: Choose plan, enter company, admin and manager details
    opt Paid plan (Plus or Premium)
        Reg->>UI: Demo payment (test card)
        Note over UI,API: Only method and last four digits are sent
    end
    UI->>API: Register company
    API->>DB: Create company (plan, plan_ends_at), admin and manager (temporary passwords)
    API->>DB: Save payment and invoice number
    API->>Mail: Send invitation emails
    API-->>UI: 201 Created
    Adm->>UI: Sign in with temporary password
    UI->>API: Login
    API-->>UI: must_change_password = true
    Adm->>UI: Choose a new password
    UI->>API: Change password
    API->>DB: Save hash, status = active
```

---

## 6. Plan Change and Plan Lock Flow

```mermaid
sequenceDiagram
    actor Adm as Admin
    participant UI as React UI
    participant API as Express API
    participant DB as MySQL

    Adm->>UI: Open Billing and Plan, choose Plus, pay with test card
    UI->>API: Change plan (plan, method, last4) with JWT
    API->>DB: Count employees, leave types, departments
    alt Usage is above the new plan limits
        API-->>UI: 403 PLAN_LIMIT (downgrade refused)
    else Allowed
        API->>DB: Update plan and plan_ends_at (365 days), insert payment
        API-->>UI: 200 OK with invoice number
    end
    Adm->>UI: Open Reports on a Basic company
    UI->>API: Request reports
    API-->>UI: 403 PLAN_REQUIRED (upgrade screen)
```

---

## 7. Screen Navigation Map

```mermaid
flowchart LR
    PR[Pricing] --> RC[Register company]
    RC --> L[Login]
    L --> FL[First login: set password] --> D[Role dashboard]
    L --> D
    D --> AL[Apply leave]
    D --> H[My history]
    D --> P[My profile]
    D --> HO[Holidays]
    D --> O[Email outbox]
    D --> AN[Announcements]
    D --> AP[Approvals - manager and admin]
    D --> U[Employees - admin]
    D --> DP[Departments - admin]
    D --> LT[Leave types - admin]
    D --> RP[Reports and PDF - admin]
    D --> B[Billing and plan - admin]
```
