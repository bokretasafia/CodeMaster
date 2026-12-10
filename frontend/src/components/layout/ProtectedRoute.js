import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { PageState } from '../ui/PageState';

export default function ProtectedRoute({ mentorOnly = false }) {
  const { isAuthenticated, loading, user } = useAuth();
  const location = useLocation();
  if (loading) return <PageState loading dark />;
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  if (mentorOnly && !user.is_mentor) return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
