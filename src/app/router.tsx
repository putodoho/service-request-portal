import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './AppShell';
import { RequestsListPage } from '../features/requests/pages/RequestsListPage';

export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <Navigate to="/requests" replace /> },
      { path: '/requests', element: <RequestsListPage /> },
      // Day 3 replaces these placeholders with the real pages.
      {
        path: '/requests/new',
        element: (
          <p className="text-sm text-slate-500">Create request — coming on Day 3.</p>
        ),
      },
      {
        path: '/requests/:requestId',
        element: (
          <p className="text-sm text-slate-500">Request detail — coming on Day 3.</p>
        ),
      },
    ],
  },
]);
