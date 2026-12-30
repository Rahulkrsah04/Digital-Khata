# Digital Khata

A full-stack digital ledger for Indian small businesses to manage customer udhaar, received payments, expenses and simple invoices in one place.

**Live demo:** [digital-khata-tt8q.onrender.com](https://digital-khata-tt8q.onrender.com)

> **Demo notice:** This website is hosted on Render's free tier. Use fictional details only; local database records may be erased after sleep, restart or redeploy.

## Features

- Account registration, login, logout and account settings
- Customer profiles and customer-wise sales and payment ledger
- Automatic outstanding balance and advance payment calculation
- Expense management, revenue summaries and dashboard analytics
- WhatsApp reminder message preparation
- Printable sale invoices and PDF saving through the browser
- CSV exports, database backup utility and transaction void history
- Responsive layouts with light and dark mode

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, Vanilla JavaScript |
| Backend | Node.js HTTP API |
| Database | SQLite (`node:sqlite`) |
| Authentication | Scrypt password hashing, random session tokens, HttpOnly cookies |
| Version control | Git and GitHub |
| Hosting | Render Free Web Service (demo) |

## Architecture

```mermaid
flowchart LR
    A[Browser] --> B[Node.js HTTP API]
    B --> C[Authentication and validation]
    C --> D[SQLite database]
    D --> B
    B --> A
```

The server owns authentication, data validation and account-specific queries; the frontend displays the resulting ledger and analytics.

## Start locally

Install **Node.js 22.13+ (Node 24 recommended)** and Git. No third-party npm dependencies are required.

```bash
git clone https://github.com/Rahulkrsah04/Digital-Khata.git
cd Digital-Khata
git checkout main
npm start
```

Open http://localhost:3000 and create an account. The database is created automatically in the private `data/` directory. To run the tests, enter `npm test`.

Do not open the HTML files directly or use GitHub Pages / Live Server: this version requires the Node backend.

## How to use

1. Sign up with your name, business, email and Indian mobile number.
2. Add a customer. Enter their phone number if you want to prepare WhatsApp reminders.
3. Record a sale/udhaar when you give goods or services on credit. A sale increases the amount owed.
4. Record a payment **only after actually receiving it**. It reduces the customer's outstanding balance. Negative balances represent advance payments. For a cash sale record both the sale and the received payment.
5. Add paid business expenses. Use invoices to create a sale and print or save the invoice as a PDF through the browser's print dialog.
6. Use reports to export the customer, ledger and expense records as CSV. Use Void to correct a mistaken entry without deleting its audit history.

Each account is independent. Amounts are stored as integer paise. The dashboard is calculated from recorded data, not mock values. Recorded cash balance means received payments minus paid expenses; it is not accounting profit. Invoice numbers are internal record IDs; invoices are not GST tax invoices.

## Deployment

The live demo is deployed from the `main` branch to Render with HTTPS and automatic deployment enabled. The public health endpoint is [`/api/health`](https://digital-khata-tt8q.onrender.com/api/health).

Deploy as a Node web service (or the included Dockerfile) with Node 24, start command `npm start`, environment `NODE_ENV=production`, an HTTPS public URL, and a **persistent writable volume** configured via `DATA_DIR`. The server uses the hosting provider's `PORT` variable and exposes `/api/health` for health checks.

A single server instance with a local persistent SQLite volume is intended for this version. Static hosting cannot run the API. An ephemeral free hosting file system can lose all records on sleep, redeploy or restart; never put actual shop records into an ephemeral demo. Set `DEMO_MODE=1` to show an in-app temporary storage warning. The Dockerfile enables secure cookies for HTTPS production hosting; for local container testing set `NODE_ENV=development`. Do not provision paid hosting without the account owner's approval.

## Backup and security

Password hashes use scrypt with random salts. Sessions use random hashed tokens and HttpOnly SameSite cookies; production cookies require HTTPS. Server-side ownership checks, prepared SQL statements, input validation, cross-site request checks and login rate limits are included.

Use a private location outside the web root for database files and backups. Make a consistent SQLite backup with:

```bash
node backup.js /private/path/digital-khata-backup.sqlite
```

Copy backups to secure separate storage. A backup contains sensitive account and ledger data, so do not commit or share it publicly. Test recovery on a separate instance before relying on it.

## Scope

This is a functional, single-instance MVP. It records payments and prepares WhatsApp reminders; it does not process UPI or bank payments, send messages automatically, file GST returns, verify email ownership, send password-reset emails or provide a formal accounting audit. Production use should include HTTPS, private backups, recovery testing, monitoring, a privacy policy appropriate to the business, and an independent security review.

## Verification

`npm test` exercises authentication, authorization, customer and ledger records, amount validation, calculation in paise, voiding entries, cross-account isolation, logout and persistence across a server restart.

Live HTTPS API smoke testing passed for signup, login, customer creation, sale/invoice recording, payment recording, expense recording, balance calculation and logout/login. Full visual browser testing is pending.
