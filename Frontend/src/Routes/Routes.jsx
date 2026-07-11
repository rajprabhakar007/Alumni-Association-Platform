import { createBrowserRouter, Navigate } from "react-router-dom";
import App from "../App";
import Dashboard from "../pages/dashboard.jsx";
import Directory from "../pages/directory.jsx";
import DonationDetails from "../pages/donationDetails.jsx";
import Donations from "../pages/donations.jsx";
import EventDetails from "../pages/eventDetails.jsx";
import Events from "../pages/events.jsx";
import JobDetails from "../pages/jobDetails.jsx";
import Jobs from "../pages/jobs.jsx";
import LandingPage from "../pages/landingPage.jsx";
import Login from "../pages/login.jsx";
import Messages from "../pages/messages.jsx";
import Mentorship from "../pages/mentorship.jsx";
import MentorStudentProfile from "../pages/mentorStudentProfile.jsx";
import Notifications from "../pages/notifications.jsx";
import Profile from "../pages/profile.jsx";
import Register from "../pages/register.jsx";
import StoryDetails from "../pages/storyDetails.jsx";
import Stories from "../pages/stories.jsx";
import ProtectedRoute from "./Protected_Route.jsx";

export const routes = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      { index: true, element: <Navigate to="/dashboard" replace /> },
      { path: "landingPage", element: <LandingPage /> },
      { path: "login", element: <Login /> },
      { path: "register", element: <Register /> },
      {
        element: <ProtectedRoute />,
        children: [
          { path: "dashboard", element: <Dashboard /> },
          { path: "profile", element: <Profile /> },
          { path: "profile/:userId", element: <Profile /> },
          { path: "directory", element: <Directory /> },
          { path: "jobs", element: <Jobs /> },
          { path: "jobs/:jobId", element: <JobDetails /> },
          { path: "events", element: <Events /> },
          { path: "events/:eventId", element: <EventDetails /> },
          { path: "mentorship", element: <Mentorship /> },
          { path: "mentorship/:profileSlug", element: <MentorStudentProfile /> },
          { path: "messages", element: <Messages /> },
          { path: "notifications", element: <Notifications /> },
          { path: "donations", element: <Donations /> },
          { path: "donations/:donationId", element: <DonationDetails /> },
          { path: "stories", element: <Stories /> },
          { path: "stories/:storyId", element: <StoryDetails /> },
        ],
      },
      { path: "*", element: <Navigate to="/dashboard" replace /> },
    ],
  },
]);
