import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './AppShell';
import { RequireAuth } from '../features/auth/RequireAuth';
import { RequestsListPage } from '../features/requests/pages/RequestsListPage';
import { RequestDetailPage } from '../features/requests/pages/RequestDetailPage';
import { CreateRequestPage } from '../features/requests/pages/CreateRequestPage';

export const router = createBrowserRouter([
  {
    element: (
      <RequireAuth>
        <AppShell />
      </RequireAuth>
    ),
    children: [
      { path: '/', element: <Navigate to="/requests" replace /> },
      { path: '/requests', element: <RequestsListPage /> },
      { path: '/requests/new', element: <CreateRequestPage /> },
      { path: '/requests/:requestId', element: <RequestDetailPage /> },
    ],
  },
]);
