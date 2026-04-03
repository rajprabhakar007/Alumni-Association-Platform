import { createBrowserRouter } from "react-router-dom";
import App from "../App";

import Dashboard from "../pages/dashboard.jsx";
import Register from "../pages/register.jsx"
import Login from "../pages/login.jsx"
import Dummy from "../pages/dummy.jsx"
import LandingPage from "../pages/landingPage.jsx";
import EducationInfo from "../components/registration/educationInfoForm.jsx";
import Profile from "../pages/profile.jsx";
export const routes = createBrowserRouter([
  {
    path: "/",
    element: <App />,
    children: [
      {
        index: true,
        element: <Dashboard />,
      },
      {
      path: "dashboard", // explicit /dashboard route
      element: <Dashboard />,
      },
      {
        path: "register",
        element: <Register/>
      },
      {
        path: "login",
        element: <Login/>
      },
      {
        path: "dummy",
        element: <Dummy/>
      },
      {
        path: "landingPage",
        element: <LandingPage/>
      },
      {
        path: "educationInfo",
        element: <EducationInfo/>
      },
      {
        path: "profile",
        element: <Profile/>
      },
    ],
  },
]);
