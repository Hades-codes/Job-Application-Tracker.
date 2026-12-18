# JobTrack – Job Application Tracker

## 1. Project Name and Description

**JobTrack** is a MERN stack web application that helps job seekers manage and track their job applications in one place. Users can organize applications, monitor recruitment progress, and analyze their job-search activity.

## 2. Features and Functionality

- Dashboard with application statistics.
- Add, edit, view, and delete job applications.
- Track application statuses: Applied, Interview, Selected, Rejected, and Offer Received.
- Search, filter, sort, and paginate applications.
- Kanban board for visual application tracking.
- Follow-up reminders.
- Application activity timeline.
- Smart Application Insights:
  - Application-to-interview conversion rate.
  - Interview-to-offer conversion rate.
  - Average company response time.
  - Weekly application trends.
  - Job source performance.
  - Application status distribution.
  - Monthly performance comparison.

## 3. Technologies Used

| Category | Technologies |
|---|---|
| Frontend | React.js, JavaScript, HTML, CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| API Communication | Axios, REST APIs |
| Development Tools | VS Code, Code0, Git, GitHub |
| Testing | Postman / Thunder Client |

## 4. Application Architecture

JobTrack follows the MERN stack architecture.

![JobTrack Application Architecture](https://github.com/user-attachments/assets/db46119f-4e94-48ac-993a-b731ea3858df)

- **React:** Handles the user interface and frontend interactions.
- **Node.js and Express.js:** Handle backend logic and REST APIs.
- **MongoDB:** Stores application data.
- **Mongoose:** Manages database schemas and operations.

## 5. Setup and Installation Instructions

### Prerequisites

- Node.js
- npm
- MongoDB Atlas account or local MongoDB
- Git

### Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
cd YOUR_REPOSITORY
```

### Install Frontend Dependencies

```bash
cd client
npm install
```

### Install Backend Dependencies

Open another terminal:

```bash
cd server
npm install
```

### Configure Environment Variables

Create a `.env` file inside the `server` directory:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
```

Replace the MongoDB placeholder with your own connection string.

**Do not upload your `.env` file or database credentials to GitHub.**

## 6. Instructions to Run the Application

### Start Backend

```bash
cd server
npm run dev
```

### Start Frontend

In another terminal:

```bash
cd client
npm run dev
```

Open the frontend URL displayed in your terminal, usually:

`http://localhost:5173`

The backend usually runs at:

`http://localhost:5000`

## 7. Screenshots or Demonstration

Add screenshots of your actual application in the `docs/screenshots/snapshots` directory.

### Dashboard

<img width="1861" height="827" alt="Screenshot 2026-12-18 143120" src="https://github.com/user-attachments/assets/465a8f5e-33c1-44a8-b2a9-5f8093864b0d" />

### Application Management

<img width="1896" height="847" alt="Screenshot 2026-12-18 143741" src="https://github.com/user-attachments/assets/8b932e9b-dd00-4c50-b44f-26b3a7a67023" />

### Kanban Board

<img width="1907" height="835" alt="Screenshot 2026-12-18 143851" src="https://github.com/user-attachments/assets/401362e5-17bc-4675-af98-be0c5cb49a20" />

### Smart Application Insights

<img width="300" height="500" alt="Screenshot 2026-12-18 144741" src="https://github.com/user-attachments/assets/99c61407-f5ab-488b-a4c3-134622779629" />


**Live Demo:** (https://job-application-tracker-vzeb.vercel.app/)

**Demo Video:** "C:\Users\vinee\Videos\Captures\JobTrack — Job Application Tracker - Google Chrome 2026-12-18 22-10-03.mp4"

## 8. AI Development Experience – Code0

Code0 was used as an AI-assisted development tool during the development of JobTrack.

It supported code understanding, implementation, and debugging. AI-generated suggestions were reviewed and tested before being integrated into the project.

For more information, refer to `docs/code0-development-log.md`.

### Specific Code0 Development Tasks

1. **Project Architecture:** Used Code0 to review the project structure and understand the frontend and backend organization.
2. **Backend API Development:** Used Code0 to assist with REST API implementation and backend code improvements.
3. **MongoDB Integration:** Used Code0 to assist with database integration and data handling.
4. **Frontend Development:** Used Code0 to assist with React components and frontend improvements.
5. **Debugging and Code Review:** Used Code0 to identify issues, review suggested fixes, and improve code quality.

The implementation was independently reviewed and tested to verify functionality.
