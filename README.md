Steps to run the project
1. Install Node JS - https://nodejs.org/en
2. Install Angular - npm install -g @angular/cli
3. Open the Command prompt(CMD) and run "npm start" - to initiate front end execution
4. Open another command prompt(CMD) and run "node server.js" - to initiate back end execution
# Online Booking Portal

A full-stack web application for online registration, package booking and member management, built with **Angular**, **Node.js / Express** and **MongoDB**.

Users can register, log in, browse and purchase service packages, apply coupons and manage their profile. Managers get an admin area to add, edit, search and remove members.

> Developed as part of the M.Sc. Computer Science programme at IU International University of Applied Sciences (course DLMCSPSE01 – Project: Software Engineering).

---

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Architecture](#architecture)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [API Reference](#api-reference)
- [Testing](#testing)
- [Known Limitations](#known-limitations)
- [Roadmap: AI Extensions](#roadmap-ai-extensions)
- [Author](#author)

---

## Features

**For users**
- Registration with e-mail availability check
- Login with route protection (Angular route guards)
- Personal profile page with editable details
- Browse available service packages
- Purchase packages, apply coupon codes and complete a payment step
- Contact page

**For managers (admin area)**
- Dashboard with a list of all registered members
- Add new members
- Edit member information and assigned packages
- Search members by name
- Delete members

**General**
- Responsive UI with Bootstrap 5
- Separate guards for logged-in users and administrators
- Custom 404 page

---

## Tech Stack

| Layer     | Technology                                  |
|-----------|---------------------------------------------|
| Frontend  | Angular 12, TypeScript 4.3, Bootstrap 5, RxJS |
| Backend   | Node.js, Express 4, CORS, body-parser       |
| Database  | MongoDB (official Node.js driver)           |
| Testing   | Karma, Jasmine                              |
| Tooling   | Angular CLI, nodemon                        |

---

## Architecture

```
┌──────────────────────┐      HTTP / JSON      ┌──────────────────────┐      ┌───────────┐
│  Angular frontend    │  ───────────────────▶ │  Express REST API    │ ───▶ │  MongoDB  │
│  localhost:4200      │  ◀─────────────────── │  localhost:3000      │ ◀─── │           │
│  components, guards, │                       │  routes for users,   │      │  users    │
│  services            │                       │  packages, payments  │      │           │
└──────────────────────┘                       └──────────────────────┘      └───────────┘
```

The Angular services (`users.service.ts`, `pack.service.ts`) call the REST API. The Express server handles requests and reads from and writes to MongoDB.

---

## Project Structure

```
├── backend/
│   └── app.js                 # Express app: routes and database access
├── server.js                  # Starts the HTTP server on port 3000
├── src/
│   └── app/
│       ├── login/             # Login page
│       ├── register/          # Registration page
│       ├── userprofile/       # User profile
│       ├── mempackages/       # Package overview
│       ├── purchasepackages/  # Package purchase
│       ├── payment/           # Payment step
│       ├── coupondata/        # Coupon handling
│       ├── manager/           # Admin dashboard
│       ├── manageraddnewmember/
│       ├── memberinfoedit/
│       ├── navigationbar/  footer/  slide/  contact/  notfound/
│       ├── auth.guard.ts      # Protects user routes
│       ├── admin.guard.ts     # Protects admin routes
│       ├── log.guard.ts
│       ├── users.service.ts   # API calls for users
│       └── pack.service.ts    # API calls for packages
├── angular.json
└── package.json
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/en) (LTS version)
- Angular CLI:
  ```bash
  npm install -g @angular/cli
  ```
- A MongoDB database (local installation or MongoDB Atlas)

### Installation

```bash
git clone https://github.com/kevinjose0015/<repository-name>.git
cd <repository-name>
npm install
```

### Configuration

Set your MongoDB connection string as an environment variable instead of writing it into the code:

```bash
# Windows (CMD)
set MONGODB_URI=<your-connection-string>

# macOS / Linux
export MONGODB_URI=<your-connection-string>
```

### Run the application

Open **two terminals**:

**Terminal 1 – Backend**
```bash
node server.js
```
The API runs at `http://localhost:3000`.

**Terminal 2 – Frontend**
```bash
npm start
```
The app runs at `http://localhost:4200`.

> **Note:** The `start` script uses Windows `set` syntax for `NODE_OPTIONS=--openssl-legacy-provider`. On macOS or Linux, run `NODE_OPTIONS=--openssl-legacy-provider ng serve` instead.

---

## API Reference

| Method | Endpoint                   | Description                                   |
|--------|----------------------------|-----------------------------------------------|
| POST   | `/register`                | Register a new user                           |
| POST   | `/login`                   | Log in a user                                 |
| GET    | `/allusers`                | List all users (without passwords)            |
| GET    | `/uemailcheck/:uemail`     | Check whether an e-mail is already registered |
| GET    | `/getuser/:userid`         | Get a user by ID                              |
| GET    | `/profile/:userid`         | Get a user's profile                          |
| PUT    | `/cart`                    | Update a user's package and payment details   |
| PUT    | `/updateuser`              | Update a user's profile                       |
| DELETE | `/deleteuser/:userid`      | Delete a user                                 |
| GET    | `/searchuser/:searchtxt`   | Search users by first name                    |

---

## Testing

Run the unit tests with Karma and Jasmine:

```bash
npm test
```

---

## Known Limitations

This project was built for learning purposes. Before any production use, the following would need to change:

- **Authentication:** Passwords are stored without hashing, and the backend does not check tokens. A production version would use password hashing (e.g. bcrypt) and token-based authentication (e.g. JWT).
- **Authorisation:** API routes are not protected on the server side. Route guards currently exist only in the Angular frontend.
- **Configuration:** Secrets must be stored in environment variables, never in source code.
- **Input validation:** Requests are not validated, and the search endpoint builds a regular expression directly from user input.
- **Framework version:** Angular 12 is no longer supported and should be upgraded to a current version.
- **Test coverage:** Only the default generated tests exist so far.

---

## Roadmap: AI Extensions

Planned extensions that use large language models (e.g. via the Claude API):

1. **AI booking assistant**
   A chat assistant that answers user questions about packages, prices and bookings in natural language, and guides users through the booking process.

2. **Personalised package recommendations**
   Suggest suitable packages based on a user's profile, goals and booking history.

3. **AI insights for the manager dashboard**
   Analyse member and booking data and generate plain-language summaries, such as trends in bookings, popular packages and members whose packages are about to expire.

4. **Natural-language search for managers**
   Let managers search members with questions like *"Show members whose package expires this month"* instead of exact name matches.

5. **Automated communication**
   Generate personalised reminder and follow-up e-mails, for example before a package expires.

6. **Safety and reliability for AI features**
   - Validate all model outputs against the database before showing them
   - Keep personal data minimal and protected when sending it to an AI service (GDPR)
   - Log AI actions and require manager approval for changes made by an AI agent

---

## Author

**Kevin Jose**
M.Sc. Computer Science, IU International University of Applied Sciences
[LinkedIn](<your-linkedin-url>) · [E-mail](mailto:<your-email>)
