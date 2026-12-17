# Doctor Booking Portal

A full-stack web app for booking doctor's appointments, built with **Angular**, **Node.js / Express** and **MongoDB**. Patients find a doctor and book a free time, doctors manage their opening hours and schedule, and an admin manages accounts.

This is a demo with fictional doctors. It is not intended for real patients or real health data.

## Features

**Patients**
- Search doctors by specialty or name
- See free 30-minute times for the next 30 days
- Book and cancel appointments
- Describe a problem and get a suggestion for the right specialty from the app's own neural network
- See suggested times that learn from earlier bookings
- Optional: chat with a booking assistant that finds doctors and free times

**Doctors**
- See and cancel their own appointments
- Set their weekly opening hours

**Admin**
- Add and remove doctors
- View and delete patients

## Screenshots

All doctors, patients and appointments shown are fictional.

**Find a doctor**

![List of doctors with filters for specialty and name](docs/screenshots/find-a-doctor.png)

**Choose a free time**

![Weekly calendar of free times with one time selected](docs/screenshots/book-a-time.png)

**Patient: appointments**

![A patient's list of upcoming appointments](docs/screenshots/appointments.png)

**Doctor: opening hours**

![Form where a doctor sets weekly opening hours](docs/screenshots/opening-hours.png)

**Admin: doctors and patients**

![Admin page with a list of doctors, a form to add a doctor and a list of patients](docs/screenshots/admin.png)

**On a phone**

![Phone views of the doctor list, the free times and a patient's appointments](docs/screenshots/phone.png)

## How it works

```
Angular 21  --HTTP/JSON-->  Express 5 API  -->  MongoDB
                                 |
                                 +-- own models (specialty network, time suggestions)
                                 |
                                 +-- optional -->  Claude API
```

| Folder / file                        | Purpose                                             |
|--------------------------------------|-----------------------------------------------------|
| `backend/src/app.js`                 | Connects routes, rate limits and error handling     |
| `backend/src/auth.js`                | Password hashing, login tokens and role checks      |
| `backend/src/slots.js`               | Calculates free times in clinic time (Europe/Berlin) |
| `backend/src/db.js`                  | Database connection and unique indexes              |
| `backend/src/validation.js`          | Checks all incoming data                            |
| `backend/src/ai.js`                  | Claude as a second opinion for the specialty        |
| `backend/src/assistant.js`           | Booking assistant with tools                        |
| `backend/src/ml/`                    | Specialty network and time suggestions in JavaScript |
| `ml/`                                | Training, test data and benchmarks                  |
| `backend/src/routes/`                | API endpoints                                       |
| `frontend/src/app/core/`             | API calls, login state and route guards             |
| `frontend/src/app/pages/`            | One file per page                                   |

### Design decisions

- **No double booking:** A unique database index allows only one active appointment per doctor, date and time. Checking first and saving afterwards would not be enough, because two requests can arrive at the same moment. A test sends ten bookings at once and expects exactly one to succeed.
- **Access control on the server:** Every protected request checks the login token and the user's role. The Angular route guards only hide pages.
- **Own model first:** A small neural network, trained in PyTorch and run in plain Node.js, suggests the specialty on the app's own server. If it is unsure, the text goes to Claude only if the patient has agreed. See [ml/README.md](ml/README.md) for the design, the results and the limits.
- **The assistant cannot book:** Claude can search doctors, look up free times and propose one. The server checks every tool input, and the patient has to press the button. A test lets the model propose an impossible time and expects the server to refuse it.
- **Privacy:** Texts and chats are not stored. What the app learned about a patient's preferred times is deleted with the account.

## Getting started

You need [Node.js](https://nodejs.org) 22.22.3 or later (or 24.15 or later) and a MongoDB database (local or MongoDB Atlas).

```bash
git clone https://github.com/kevinjose2/Online-AI-Enabled-Doctor-Booking-Portal.git
cd Online-AI-Enabled-Doctor-Booking-Portal/backend
npm install
cp .env.example .env
```

Fill in `.env`, then create the admin and the demo doctors and start the API:

```bash
npm run seed
npm start
```

In a second terminal, start the frontend:

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:4200`. Register to try the app as a patient. Demo doctors log in with their last name, for example `sahin@example.com`, and the `DEMO_DOCTOR_PASSWORD` from your `.env`.

To run everything from one server, run `npm run build` in `frontend` and then `npm start` in `backend`. The app is then available at `http://localhost:3000`.

### Settings (`backend/.env`)

| Variable               | Required | Meaning                                              |
|------------------------|----------|------------------------------------------------------|
| `MONGODB_URI`          | yes      | Database connection string                           |
| `JWT_SECRET`           | yes      | Random value with at least 32 characters             |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `DEMO_DOCTOR_PASSWORD` | for seed | First accounts; passwords need at least 10 characters |
| `DB_NAME`, `PORT`, `FRONTEND_ORIGIN` | no | Have default values                            |
| `ANTHROPIC_API_KEY`    | no       | Switches on the assistant and Claude's second opinion |
| `AI_MODEL`             | no       | Claude model, default `claude-haiku-5-5`             |

## Tests

With MongoDB running:

```bash
cd backend
npm test
```

The 22 tests cover login, roles, free times, simultaneous bookings, privacy between patients, the specialty network (same results as PyTorch, minimum quality), the time suggestions and the assistant (with a replacement for the real model). They use a temporary database and delete it afterwards. GitHub Actions runs them on every push and also builds the frontend. There are no automated frontend tests yet.

## API

| Method | Endpoint                        | Access          |
|--------|---------------------------------|-----------------|
| GET    | `/api/config`                   | everyone        |
| POST   | `/api/auth/register`            | everyone        |
| POST   | `/api/auth/login`               | everyone        |
| GET    | `/api/auth/me`                  | logged in       |
| GET    | `/api/doctors`                  | everyone        |
| GET    | `/api/doctors/:id`              | everyone        |
| GET    | `/api/doctors/:id/slots`        | everyone        |
| GET    | `/api/doctors/:id/recommended-times` | patient    |
| GET, PUT | `/api/doctors/me/availability` | doctor         |
| GET    | `/api/appointments`             | patient, doctor |
| POST   | `/api/appointments`             | patient         |
| POST   | `/api/appointments/:id/cancel`  | patient, doctor |
| POST   | `/api/suggest-specialty`        | patient         |
| POST   | `/api/assistant`                | patient         |
| POST, DELETE | `/api/admin/doctors`      | admin           |
| GET, DELETE  | `/api/admin/patients`     | admin           |

## Built with Claude

I created the original fitness club app and decided what the rebuild should become. [Claude](https://claude.ai), Anthropic's AI assistant, supported the rebuild in December 2026:

| Area                    | How Claude helped                                                                                   |
|-------------------------|-----------------------------------------------------------------------------------------------------|
| **Code**                | Wrote the new Angular frontend and the Express / MongoDB backend                                    |
| **Feature integration** | Added doctor search, booking, opening hours, the admin area and secure login                        |
| **AI and ML**           | Wrote the specialty network with its synthetic data, the time suggestions, the booking assistant and the benchmarks |
| **Testing**             | Wrote the backend tests, checked the app in a browser and fixed the bugs found                      |
| **Git and GitHub**      | Created the feature branch, commits and pushes, and updated `main`; I merged the rebuild through a pull request |
| **Documentation**       | Wrote this README                                                                                   |

## Known limitations

- No e-mail confirmation, password reset or appointment reminders
- The login token is kept in the browser's `sessionStorage`; a production app should consider HttpOnly cookies
- The specialty network was trained and tested only on synthetic texts, see [ml/README.md](ml/README.md)
- The booking assistant has been tested with a scripted replacement, not yet with the real Claude API
- Real health data would need further work, including GDPR compliance, encryption and an audit log

## Author

**Kevin Jose**, M.Sc. Computer Science · [GitHub](https://github.com/kevinjose2)
