# Clinic Appointment & Patient Record System

The Clinic Appointment & Patient Record System is a web‑based healthcare management application developed using Spring Boot. The system allows patients to book appointments, doctors to manage medical records and prescriptions, and administrators to manage users and system operations securely through JWT‑based authentication and role‑based access control.

Group Members: Eisha Gieder, Kalkidan Tadesse


## Backend Tech Stack
| Technology | Purpose |
|------------|---------|
| Java | Programming Language |
| Spring Boot | Backend Framework |
| Spring Security | Authentication & Authorization |
| JWT | Secure Authentication |
| Spring Data JPA | Database Access |
| Hibernate | ORM |
| Flyway | Database Migration |
| H2 | Development Database |
| PostgreSQL | Production Database |
| Maven | Build Tool |
| Swagger/OpenAPI | API Documentation |
| Docker | Deployment |

## Frontend Tech Stack
| Technology | Purpose |
|-----------|---------|
| HTML5 | Page Structure |
| CSS3 | Styling |
| JavaScript | Client-side Logic |
| Fetch API | API Communication |

## Features
- Appointment Scheduling – create, view, and manage patient appointments.
- Doctor & Patient Management – CRUD operations for doctors, patients, and medical records.
- Secure Authentication – JWT based authentication with role based access control.
- RESTful API – backend services exposed via clean, documented endpoints (Swagger UI available).
- Responsive Front end Dashboard – static HTML/JS UI for administrators and patients.
- Docker Configuration – ready to run containers for easy deployment.

## How to Build
1. Clone the repository:
```bash
git clone https://github.com/YOUR_USERNAME/Clinic-Appointment-Patient-Record-System.git
cd Clinic-Appointment-Patient-Record-System
```
2. Build the project:
```bash
mvn clean package -DskipTests
```
3. After a successful build, the generated JAR file will be available in:
```
target/
```

## Deployed URL
Deployment URL will be updated after deployment.
https://your-deployed-url.com
