import { useAuth } from '../context/AuthContext';
import AdminDashboardPage from './AdminDashboardPage';
import AttendantDashboardPage from './AttendantDashboardPage';

export default function RoleBasedDashboard() {
  const { user } = useAuth();
  // Default to attendant dashboard if role is not admin (for safety)
  return user && user.role === 'admin' ? <AdminDashboardPage /> : <AttendantDashboardPage />;
}