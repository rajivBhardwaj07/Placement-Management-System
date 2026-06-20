// Route table: public auth routes + role-guarded layouts and feature pages.
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import ProtectedRoute, { HOME_BY_ROLE } from './routes/ProtectedRoute.jsx';
import AppLayout from './layouts/AppLayout.jsx';

import LoginPage from './features/auth/LoginPage.jsx';
import RegisterPage from './features/auth/RegisterPage.jsx';
import { ForgotPasswordPage, ResetPasswordPage } from './features/auth/ResetPasswordPages.jsx';

import StudentDashboard from './features/student/StudentDashboard.jsx';
import StudentProfile from './features/student/StudentProfile.jsx';
import StudentDrives from './features/student/StudentDrives.jsx';
import MyApplications from './features/student/MyApplications.jsx';
import AITools from './features/student/AITools.jsx';
import AnnouncementsView from './features/announcements/AnnouncementsView.jsx';

import CompanyDashboard from './features/company/CompanyDashboard.jsx';
import CompanyDrives from './features/company/CompanyDrives.jsx';
import CompanyProfile from './features/company/CompanyProfile.jsx';

import AdminDashboard from './features/admin/AdminDashboard.jsx';
import AdminStudents from './features/admin/AdminStudents.jsx';
import AdminCompanies from './features/admin/AdminCompanies.jsx';
import AdminDrives from './features/admin/AdminDrives.jsx';
import AdminAnnouncements from './features/admin/AdminAnnouncements.jsx';
import AdminReports from './features/admin/AdminReports.jsx';

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="grid h-screen place-items-center text-gray-500">Loading…</div>;
  return <Navigate to={user ? HOME_BY_ROLE[user.role] || '/login' : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Student */}
      <Route path="/student" element={<ProtectedRoute roles={['student']}><AppLayout /></ProtectedRoute>}>
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="drives" element={<StudentDrives />} />
        <Route path="applications" element={<MyApplications />} />
        <Route path="ai" element={<AITools />} />
        <Route path="announcements" element={<AnnouncementsView />} />
      </Route>

      {/* Company */}
      <Route path="/company" element={<ProtectedRoute roles={['company']}><AppLayout /></ProtectedRoute>}>
        <Route index element={<CompanyDashboard />} />
        <Route path="drives" element={<CompanyDrives />} />
        <Route path="profile" element={<CompanyProfile />} />
      </Route>

      {/* Admin / TPO */}
      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><AppLayout /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="companies" element={<AdminCompanies />} />
        <Route path="drives" element={<AdminDrives />} />
        <Route path="announcements" element={<AdminAnnouncements />} />
        <Route path="reports" element={<AdminReports />} />
      </Route>

      <Route path="/" element={<RootRedirect />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
