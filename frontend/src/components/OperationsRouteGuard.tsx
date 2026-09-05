import React from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AccessDenied from '../pages/AccessDenied';

interface OperationsRouteGuardProps {
  children: React.ReactNode;
  requiredRole?: string[];
  checkZone?: boolean;
  checkDivision?: boolean;
}

export default function OperationsRouteGuard({
  children,
  requiredRole,
  checkZone = false,
  checkDivision = false,
}: OperationsRouteGuardProps) {
  const { isAuthenticated, user, role, permissions } = useAuth();
  const location = useLocation();
  const { zoneId, divisionId } = useParams<{ zoneId?: string; divisionId?: string }>();

  // 1. Must be authenticated operator
  if (!isAuthenticated || !user || role === 'PASSENGER') {
    return <Navigate to="/operations/login" state={{ from: location.pathname }} replace />;
  }

  // 2. Check role restriction if provided
  if (requiredRole && requiredRole.length > 0 && !requiredRole.includes(role)) {
    return (
      <AccessDenied
        reason={`Your role (${role.replace(/_/g, ' ')}) does not have permission to view this operational section.`}
      />
    );
  }

  // 3. Check zone restriction
  if (checkZone && zoneId) {
    if (!permissions.isZoneAuthorized(zoneId)) {
      return (
        <AccessDenied
          reason={`Zone Control Restricted: You do not have authorization to manage ${zoneId.toUpperCase()} Zone.`}
          assignedZone={user.zone_id}
          assignedDivision={user.division_id}
        />
      );
    }
  }

  // 4. Check division restriction
  if (checkDivision && divisionId) {
    if (!permissions.isDivisionAuthorized(divisionId)) {
      return (
        <AccessDenied
          reason={`Division Control Restricted: You do not have authorization for ${divisionId.toUpperCase()} Division.`}
          assignedZone={user.zone_id}
          assignedDivision={user.division_id}
        />
      );
    }
  }

  return <>{children}</>;
}
