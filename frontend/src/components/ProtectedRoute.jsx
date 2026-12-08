import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// No token -> back to login page "/".
// If a role is required (e.g. "agent") and the user has a different role -> /my-parcels.
function ProtectedRoute({ children, role }) {
  const { token, role: userRole } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (role && userRole !== role) {
    return <Navigate to="/my-parcels" replace />;
  }

  return children;
}

export default ProtectedRoute;
