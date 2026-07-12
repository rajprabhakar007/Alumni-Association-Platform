# EchoAlma 

EchoAlma is a full-stack alumni engagement platform for students, alumni, and administrators. It brings directory search, profile management, mentorship, jobs, events, donations, success stories, notifications, and real-time messaging into one web application.

## Table of Contents

- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Environment Variables](#environment-variables)
- [Installation](#installation)
- [Running the Project](#running-the-project)
- [Available Scripts](#available-scripts)
- [API Overview](#api-overview)
- [Frontend Routes](#frontend-routes)
- [Authentication Flow](#authentication-flow)
- [File Uploads](#file-uploads)
- [Payments](#payments)
- [Deployment Notes](#deployment-notes)
- [Troubleshooting](#troubleshooting)

## Features

- User registration and login for students and alumni
- JWT-based authentication with HTTP-only cookies
- Access token refresh flow
- Protected dashboard and internal application pages
- Alumni and student directory
- Profile management with education, experience, projects, resume, profile picture, and cover photo
- Connection requests between users
- Real-time one-to-one and group chat with Socket.IO
- Notification center with unread counts and read status updates
- Job portal with listings, job details, applications, referrals, and applicant management
- Event portal with listings, registrations, and event management
- Donation campaigns with Razorpay checkout and contribution tracking
- Mentorship marketplace with mentor profiles, services, paid bookings, reviews, and session history
- Success stories module
- Admin-style controls for jobs, events, donations, and stories based on user role
- Cloudinary-backed media uploads
- Responsive React UI built with reusable components
- Dark/light theme support

## Tech Stack

### Frontend

- React 19
- Vite 7
- React Router
- Redux Toolkit
- Axios
- Socket.IO Client
- Tailwind CSS
- Radix UI primitives
- Lucide React icons

### Backend

- Node.js
- Express 5
- MongoDB
- Mongoose
- Socket.IO
- JSON Web Tokens
- bcrypt
- cookie-parser
- multer
- Cloudinary
- Razorpay Orders API

## Project Structure

```text
AlmaConnect/
├── Backend/
│   ├── config/
│   │   ├── cloudinary.js
│   │   └── jwt.js
│   ├── controllers/
│   ├── middlewares/
│   ├── models/
│   ├── routes/
│   ├── package.json
│   └── server.js
├── Frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── app/
│   │   ├── assets/
│   │   ├── components/
│   │   ├── lib/
│   │   ├── pages/
│   │   ├── Routes/
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── vite.config.js
└── README.md
```

## Prerequisites

Make sure you have these installed before running the project:

- Node.js 18 or newer
- npm
- MongoDB running locally or a MongoDB Atlas connection string
- Cloudinary account for image and file uploads
- Razorpay account for donation and mentorship payments

## Environment Variables

Create a `.env` file inside the `Backend` folder:

```env
PORT=8080
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173
MONGO_URL=mongodb://127.0.0.1:27017/almaconnect

JWT_SECRET=your_long_random_jwt_secret

CLOUD_NAME=your_cloudinary_cloud_name
CLOUD_API_KEY=your_cloudinary_api_key
CLOUD_API_SECRET=your_cloudinary_api_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

Create a `.env` file inside the `Frontend` folder:

```env
VITE_API_URL=http://localhost:8080
VITE_SOCKET_URL=http://localhost:8080
```

### Notes

- `CLIENT_ORIGIN` must match your frontend URL.
- `JWT_SECRET` is required. The backend will fail to start if it is missing.
- `VITE_SOCKET_URL` is optional if it is the same as `VITE_API_URL`.
- In production, set `NODE_ENV=production` so auth cookies use secure cross-site settings.

## Installation

Clone the repository:

```bash
git clone https://github.com/your-username/your-repository-name.git
cd your-repository-name
```

Install backend dependencies:

```bash
cd Backend
npm install
```

Install frontend dependencies:

```bash
cd ../Frontend
npm install
```

## Running the Project

Start the backend server:

```bash
cd Backend
npm start
```

The backend runs on:

```text
http://localhost:8080
```

Start the frontend development server in another terminal:

```bash
cd Frontend
npm run dev
```

The frontend runs on:

```text
http://localhost:5173
```

Open the app in your browser:

```text
http://localhost:5173
```

## Available Scripts

### Backend

```bash
npm start
```

Starts the Express and Socket.IO server.

```bash
npm test
```

Currently a placeholder script.

### Frontend

```bash
npm run dev
```

Starts the Vite development server.

```bash
npm run build
```

Creates a production build.

```bash
npm run preview
```

Previews the production build locally.

```bash
npm run lint
```

Runs ESLint checks.

## API Overview

Base URL:

```text
http://localhost:8080
```

Health check:

```http
GET /api/health
```

### Auth

```http
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
POST /api/auth/refresh
GET  /api/auth/fetchUserDetails
```

### Users

```http
GET /api/users
```

### Profiles

```http
PUT    /api/profiles
GET    /api/profiles/me
GET    /api/profiles/:userId
POST   /api/profiles/education
PATCH  /api/profiles/education/:educationId
DELETE /api/profiles/education/:educationId
POST   /api/profiles/experience
PATCH  /api/profiles/experience/:experienceId
DELETE /api/profiles/experience/:experienceId
POST   /api/profiles/projects
PATCH  /api/profiles/projects/:projectId
DELETE /api/profiles/projects/:projectId
POST   /api/profiles/profile-picture
DELETE /api/profiles/profile-picture
POST   /api/profiles/cover-photo
DELETE /api/profiles/cover-photo
POST   /api/profiles/resume
DELETE /api/profiles/resume
```

### Connections

```http
GET    /api/connections
GET    /api/connections/statuses
GET    /api/connections/status/:userId
POST   /api/connections/:userId
PATCH  /api/connections/:connectionId/accept
PATCH  /api/connections/:connectionId/reject
DELETE /api/connections/:userId
```

### Chats

```http
GET   /api/chats
POST  /api/chats
POST  /api/chats/group
GET   /api/chats/unread-count
GET   /api/chats/:chatId
GET   /api/chats/:chatId/messages
POST  /api/chats/:chatId/messages
PATCH /api/chats/:chatId/read
```

### Notifications

```http
GET   /api/notifications
GET   /api/notifications/count
GET   /api/notifications/stream
PATCH /api/notifications/read-all
PATCH /api/notifications/:notificationId/read
```

### Jobs

```http
GET    /api/jobs
GET    /api/jobs/applied/me
GET    /api/jobs/:jobId
GET    /api/jobs/:jobId/applicants
POST   /api/jobs
PATCH  /api/jobs/:jobId
DELETE /api/jobs/:jobId
POST   /api/jobs/:jobId/apply
POST   /api/jobs/:jobId/referral
```

### Events

```http
GET    /api/events
GET    /api/events/registered/me
GET    /api/events/:eventId
GET    /api/events/:eventId/registrations
POST   /api/events
PATCH  /api/events/:eventId
DELETE /api/events/:eventId
POST   /api/events/:eventId/registrations
```

### Donations

```http
GET    /api/donations
GET    /api/donations/my/contributions
GET    /api/donations/:donationId
GET    /api/donations/:donationId/contributions
POST   /api/donations
PATCH  /api/donations/:donationId
DELETE /api/donations/:donationId
POST   /api/donations/:donationId/orders
POST   /api/donations/:donationId/verify
```

### Mentors

```http
GET   /api/mentors
GET   /api/mentors/me
GET   /api/mentors/me/sessions
GET   /api/mentors/student/sessions
POST  /api/mentors/student/sessions/:sessionId/review
PUT   /api/mentors/me
PATCH /api/mentors/me/status
POST  /api/mentors/:profileSlug/services/orders
POST  /api/mentors/:profileSlug/services/verify
GET   /api/mentors/:profileSlug
```

### Platform

```http
GET  /api/platform/donations/campaigns
POST /api/platform/donations/campaigns
POST /api/platform/donations
GET  /api/platform/mentorship
POST /api/platform/mentorship
```

### Stories

```http
GET    /api/stories
GET    /api/stories/:storyId
POST   /api/stories
PATCH  /api/stories/:storyId
DELETE /api/stories/:storyId
```

## Frontend Routes

```text
/landingPage
/login
/register
/dashboard
/profile
/profile/:userId
/directory
/jobs
/jobs/:jobId
/events
/events/:eventId
/mentorship
/mentorship/:profileSlug
/messages
/notifications
/donations
/donations/:donationId
/stories
/stories/:storyId
```

Protected pages require an authenticated user.

## Authentication Flow

- Users register or log in with email and password.
- Passwords are hashed with bcrypt before saving.
- The backend creates an access token and refresh token.
- Tokens are stored in HTTP-only cookies.
- Axios sends credentials with every request.
- If an API request returns `401`, the frontend tries `/api/auth/refresh`.
- Logout clears both auth cookies.

## File Uploads

Uploads are handled with `multer` and `multer-storage-cloudinary`.

Supported upload examples:

- Profile picture
- Cover photo
- Resume
- Job images
- Event images
- Donation campaign images
- Mentor profile and cover images
- Story images

Default upload limit:

```text
5 MB
```

Allowed image formats:

```text
jpg, jpeg, png, webp
```

Resume uploads also support:

```text
pdf
```

## Payments

The app uses Razorpay for:

- Donation contributions
- Paid mentorship bookings

Payment flow:

1. Frontend requests an order from the backend.
2. Backend creates a Razorpay order.
3. Frontend opens Razorpay Checkout.
4. Razorpay returns payment details.
5. Frontend sends payment details to the backend.
6. Backend verifies the Razorpay signature.
7. Payment status is saved in MongoDB.

## Deployment Notes

### Backend

Deploy the `Backend` folder to a Node.js hosting platform such as Render, Railway, Fly.io, or a VPS.

Set production environment variables:

```env
NODE_ENV=production
PORT=8080
CLIENT_ORIGIN=https://your-frontend-domain.com
MONGO_URL=your_mongodb_atlas_connection_string
JWT_SECRET=your_secure_secret
CLOUD_NAME=your_cloudinary_cloud_name
CLOUD_API_KEY=your_cloudinary_api_key
CLOUD_API_SECRET=your_cloudinary_api_secret
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
```

### Frontend

Deploy the `Frontend` folder to Vercel, Netlify, or another static hosting provider.

Set frontend environment variables:

```env
VITE_API_URL=https://your-backend-domain.com
VITE_SOCKET_URL=https://your-backend-domain.com
```

Build command:

```bash
npm run build
```

Output directory:

```text
dist
```

## Troubleshooting

### Backend fails with `JWT_SECRET is required`

Add `JWT_SECRET` to `Backend/.env`.

### Frontend requests fail with CORS errors

Check that `CLIENT_ORIGIN` in `Backend/.env` exactly matches the frontend URL.

For local development:

```env
CLIENT_ORIGIN=http://localhost:5173
```

### Cookies are not being set in production

Make sure:

- `NODE_ENV=production`
- frontend and backend are served over HTTPS
- `CLIENT_ORIGIN` is correct
- frontend Axios requests use credentials

### MongoDB connection fails

Check that MongoDB is running locally or that your MongoDB Atlas URI is correct.

Local MongoDB example:

```env
MONGO_URL=mongodb://127.0.0.1:27017/almaconnect
```

### Cloudinary uploads fail

Check:

- `CLOUD_NAME`
- `CLOUD_API_KEY`
- `CLOUD_API_SECRET`
- file size is under 5 MB
- file format is supported

### Razorpay checkout does not open

Check:

- backend Razorpay environment variables
- browser network tab for order creation errors
- internet connection
- Razorpay script loading from `https://checkout.razorpay.com/v1/checkout.js`

## License

This project is licensed under the ISC License.

## Author

Created by Raj Prabhakar, Aditya Roy, Shalini Jha, Sumitra Saha, Ashutosh Sharma.
