# TicketTally

TicketTally is an event ticketing and access-control application. Organizers can
manage events and ticket tiers, attendees can purchase and manage tickets, and
staff can validate tickets at the gate.

## Features

- Event and ticket-tier management
- User registration, sign-in, and role-based access
- Ticket purchasing, QR codes, and a wallet ledger
- Gate scanning and attendance tracking
- Dashboards and reports
- Optional ticket email delivery

## Tech stack

- **Frontend:** React 19, React Router, Redux Toolkit
- **Backend:** Java 17, Spring Boot 3.2, Spring Security, Spring Data JPA
- **Database:** MySQL
- **API documentation:** Springdoc OpenAPI / Swagger UI

## Prerequisites

- Java 17 or newer
- Maven
- Node.js and npm
- MySQL

## Run locally

### 1. Clone the repository

```sh
git clone https://github.com/kowthamibm-a11y/TicketTally.git
cd TicketTally
```

### 2. Create the database

Create a MySQL database named `tickettally_db`:

```sql
CREATE DATABASE tickettally_db;
```

The backend uses `DB_USERNAME` and `DB_PASSWORD` for its MySQL credentials.
Set these environment variables in the terminal where you will run the backend.
For example, in PowerShell:

```powershell
$env:DB_USERNAME = "your_mysql_username"
$env:DB_PASSWORD = "your_mysql_password"
$env:JWT_SECRET = "replace-with-a-random-secret-at-least-32-characters-long"
```

`JWT_SECRET` has a local-development default, but set a private value for your
own environment and never use the default in a deployed application.

### 3. Start the backend

From the `backend` directory, run:

```sh
mvn spring-boot:run
```

The API listens on `http://localhost:8082`. Interactive API documentation is
available at `http://localhost:8082/swagger-ui/index.html`.

The application creates or updates its tables on startup. By default, ticket
emails are not sent; configure SMTP settings in
`backend/src/main/resources/application.properties` to enable email delivery.

### 4. Start the frontend

In another terminal:

```sh
cd frontend
npm install
```

The backend's default CORS configuration allows the frontend at port `8081`.
Start the React development server on that port:

```powershell
$env:PORT = "8081"
npm start
```

Then open `http://localhost:8081`. The frontend connects to the backend on port
`8082` using the current browser hostname.

If you host the frontend on a different origin, set
`APP_CORS_ALLOWED_ORIGINS` for the backend to a comma-separated list of allowed
origins.

## Tests

Run backend tests from `backend`:

```sh
mvn test
```

Run frontend tests from `frontend`:

```sh
npm test
```

Create a production frontend build with:

```sh
npm run build
```
