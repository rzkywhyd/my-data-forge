import { createBrowserRouter } from "react-router-dom";

import Login from "../pages/Login";
import MainPage from "../pages/MainPage";
import MainLayout from "../layouts/MainLayout";
import TableSettings from "../pages/TableSettings";
import UserPage from "@/pages/UserPage";
import PersonalPage from "@/pages/PersonalPage";
import AccessManagementPage from "@/pages/AccessManagementPage";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Login />,
  },
  {
    element: <MainLayout />,
    children: [
      {
        path: "/main",
        element: <MainPage />,
      },
      {
        path: "/table-settings",
        element: <TableSettings />,
      },
      {
        path: "/table-settings/:slug",
        element: <TableSettings />,
      },
      {
        path: "/users",
        element: <UserPage />,
      },
      {
        path: "/personals",
        element: <PersonalPage />,
      },
      {
        path: "/access-managements",
        element: <AccessManagementPage />,
      },
    ],
  },
]);
