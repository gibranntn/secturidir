import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import DashboardLayout from './layouts/DashboardLayout';
import Dashboard from './pages/Dashboard';
import ListsIndex from './pages/ListsIndex';
import ListDetails from './pages/ListDetails';
import CampaignsIndex from './pages/CampaignsIndex';
import CampaignCreate from './pages/CampaignCreate';
import CampaignDetails from './pages/CampaignDetails';
import EventsIndex from './pages/EventsIndex';
import EventCreate from './pages/EventCreate';
import EventDetails from './pages/EventDetails';
import EventScanner from './pages/EventScanner';
import ContactsPage from './pages/ContactsIndex';
import UsersIndex from './pages/UsersIndex';
import UserCreate from './pages/UserCreate';
import UserEdit from './pages/UserEdit';
import LoginPage from './pages/Login';
import AdminApprovals from './pages/AdminApprovals';
import BirthdayComposer from './pages/BirthdayComposer';
import InvitationResponse from './pages/InvitationResponse';
import AdminSettings from './pages/AdminSettings';

const ProtectedRoute = ({ children }: { children: React.ReactElement }) => {
  const token = localStorage.getItem('token');
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
};

const DashboardIndex = () => {
  const user = JSON.parse(localStorage.getItem('user') || '{}');
  const perms: string[] = user.role === 'ADMIN' ? [] :
    (typeof user.permissions === 'string' ? JSON.parse(user.permissions || '[]') : (user.permissions || []));
  const hasPerm = (p: string) => user.role === 'ADMIN' || perms.includes(p);

  if (hasPerm('VIEW_DASHBOARD')) return <Dashboard />;
  if (hasPerm('VIEW_LISTS')) return <Navigate to="/lists" replace />;
  if (hasPerm('VIEW_CONTACTS')) return <Navigate to="/contacts" replace />;
  if (hasPerm('VIEW_CAMPAIGNS')) return <Navigate to="/campaigns" replace />;
  if (hasPerm('VIEW_EVENTS')) return <Navigate to="/events" replace />;
  return <Navigate to="/lists" replace />;
};

function App() {
  // Main App Component
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/invitation/:token" element={<InvitationResponse />} />
        <Route path="/" element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }>
          <Route index element={<DashboardIndex />} />
          <Route path="contacts" element={<ContactsPage />} />
          <Route path="lists" element={<ListsIndex />} />
          <Route path="lists/:id" element={<ListDetails />} />
          <Route path="campaigns" element={<CampaignsIndex />} />
          <Route path="campaigns/new" element={<CampaignCreate />} />
          <Route path="campaigns/:id" element={<CampaignDetails />} />
          <Route path="events" element={<EventsIndex />} />
          <Route path="events/new" element={<EventCreate />} />
          <Route path="events/:id" element={<EventDetails />} />
          <Route path="events/:id/scan" element={<EventScanner />} />
          <Route path="users" element={<UsersIndex />} />
          <Route path="users/new" element={<UserCreate />} />
          <Route path="users/:id/edit" element={<UserEdit />} />
          <Route path="admin/approvals" element={<AdminApprovals />} />
          <Route path="admin/settings" element={<AdminSettings />} />
          <Route path="birthdays" element={<BirthdayComposer />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
