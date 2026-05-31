import { createBrowserRouter, RouterProvider, Navigate, Outlet } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Layout from './components/Layout'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'
import RoleBasedDashboard from './pages/RoleBasedDashboard'
import ParkingsPage from './pages/ParkingsPage'
import CarEntriesPage from './pages/CarEntriesPage'
import CarExitPage from './pages/CarExitPage'
import ReportsPage from './pages/ReportsPage'
import UsersPage from './pages/UsersPage'
import NotFoundPage from './pages/NotFoundPage'

const Spinner = () => (
  <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#f9fafb' }}>
    <div style={{ textAlign: 'center' }}>
      <div className="spinner" style={{ width: 40, height: 40, margin: '0 auto 12px' }} />
      <p style={{ color: '#6b7280', fontSize: 14 }}>Loading...</p>
    </div>
  </div>
)

const ProtectedRoute = ({ adminOnly = false }) => {
  const { user, loading } = useAuth()
  if (loading) return <Spinner />
  if (!user) return <Navigate to="/login" replace />
  if (adminOnly && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <Outlet />
}

const PublicRoute = () => {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) return <Navigate to="/dashboard" replace />
  return <Outlet />
}

const router = createBrowserRouter([
  { path: '/', element: <Navigate to="/dashboard" replace /> },
  {
    element: <PublicRoute />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/register', element: <RegisterPage /> },
    ],
  },
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
           { path: '/dashboard', element: <RoleBasedDashboard /> },
          { path: '/parkings', element: <ParkingsPage /> },
          { path: '/entries', element: <CarEntriesPage /> },
          { path: '/exit', element: <CarExitPage /> },
          { path: '/reports', element: <ReportsPage /> },
        ],
      },
    ],
  },
  {
    element: <ProtectedRoute adminOnly={true} />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/users', element: <UsersPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])

// AuthProvider must wrap RouterProvider so useAuth works inside route components
export default function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  )
}
