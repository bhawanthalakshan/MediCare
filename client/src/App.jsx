import React, { Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import './i18n/index.js';

// Layout components
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

// Public pages
import Home from './pages/public/Home';
import About from './pages/public/About';
import Doctors from './pages/public/Doctors';
import DoctorDetails from './pages/public/DoctorDetails';
import Login from './pages/public/Login';
import Register from './pages/public/Register';

// Patient pages
import PatientDashboard from './pages/patient/PatientDashboard';
import PatientProfile from './pages/patient/PatientProfile';
import MyAppointments from './pages/patient/MyAppointments';

// Doctor pages
import DoctorDashboard from './pages/doctor/DoctorDashboard';
import DoctorProfile from './pages/doctor/DoctorProfile';
import Availability from './pages/doctor/Availability';
import DoctorAppointments from './pages/doctor/DoctorAppointments';

// Admin pages
import AdminDashboard from './pages/admin/AdminDashboard';
import ManagePatients from './pages/admin/ManagePatients';
import ManageDoctors from './pages/admin/ManageDoctors';
import ManageUsers from './pages/admin/ManageUsers';
import ManageSpecializations from './pages/admin/ManageSpecializations';
import ManageAppointments from './pages/admin/ManageAppointments';
import Reports from './pages/admin/Reports';

const PublicOnlyRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <LoadingSpinner text="Loading..." />;
  if (user) {
    if (user.role === 'patient') return <Navigate to="/patient/dashboard" replace />;
    if (user.role === 'doctor')  return <Navigate to="/doctor/dashboard"  replace />;
    if (user.role === 'admin')   return <Navigate to="/admin/dashboard"   replace />;
  }
  return children;
};

// Determines which pages use the Navbar/Footer public shell vs. DashboardLayout sidebar
const DASHBOARD_PREFIXES = ['/patient/', '/doctor/', '/admin/'];
const useIsDashboard = () => {
  const location = useLocation();
  return DASHBOARD_PREFIXES.some(p => location.pathname.startsWith(p));
};

const AppContent = () => {
  const isDashboard = useIsDashboard();
  const { loading } = useAuth();

  if (loading) {
    return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}><LoadingSpinner text="Loading..." /></div>;
  }

  // Dashboard routes: DashboardLayout wraps each page individually (see below)
  if (isDashboard) {
    return (
      <Routes>
        {/* Patient */}
        <Route path="/patient/dashboard"    element={<ProtectedRoute allowedRoles={['patient']}><PatientDashboard /></ProtectedRoute>} />
        <Route path="/patient/profile"      element={<ProtectedRoute allowedRoles={['patient']}><PatientProfile /></ProtectedRoute>} />
        <Route path="/patient/appointments" element={<ProtectedRoute allowedRoles={['patient']}><MyAppointments /></ProtectedRoute>} />

        {/* Doctor */}
        <Route path="/doctor/dashboard"    element={<ProtectedRoute allowedRoles={['doctor']}><DoctorDashboard /></ProtectedRoute>} />
        <Route path="/doctor/profile"      element={<ProtectedRoute allowedRoles={['doctor']}><DoctorProfile /></ProtectedRoute>} />
        <Route path="/doctor/availability" element={<ProtectedRoute allowedRoles={['doctor']}><Availability /></ProtectedRoute>} />
        <Route path="/doctor/appointments" element={<ProtectedRoute allowedRoles={['doctor']}><DoctorAppointments /></ProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin/dashboard"       element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>} />
        <Route path="/admin/patients"        element={<ProtectedRoute allowedRoles={['admin']}><ManagePatients /></ProtectedRoute>} />
        <Route path="/admin/doctors"         element={<ProtectedRoute allowedRoles={['admin']}><ManageDoctors /></ProtectedRoute>} />
        <Route path="/admin/users"           element={<ProtectedRoute allowedRoles={['admin']}><ManageUsers /></ProtectedRoute>} />
        <Route path="/admin/specializations" element={<ProtectedRoute allowedRoles={['admin']}><ManageSpecializations /></ProtectedRoute>} />
        <Route path="/admin/appointments"    element={<ProtectedRoute allowedRoles={['admin']}><ManageAppointments /></ProtectedRoute>} />
        <Route path="/admin/reports"         element={<ProtectedRoute allowedRoles={['admin']}><Reports /></ProtectedRoute>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Public shell: top navbar + footer
  return (
    <div className="page-wrapper">
      <Navbar />
      <main className="main-content">
        <Routes>
          <Route path="/"          element={<Home />} />
          <Route path="/about"     element={<About />} />
          <Route path="/doctors"   element={<Doctors />} />
          <Route path="/doctors/:id" element={<DoctorDetails />} />
          <Route path="/login"     element={<PublicOnlyRoute><Login /></PublicOnlyRoute>} />
          <Route path="/register"  element={<PublicOnlyRoute><Register /></PublicOnlyRoute>} />
          <Route path="*"          element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
};

const App = () => (
  <BrowserRouter>
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  </BrowserRouter>
);

export default App;
