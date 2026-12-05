import { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { Loader2 } from "@/components/icons";
import { usePortalAuth } from "@/hooks/usePortalAuth";
import type { AdminRole } from "@/lib/admin-utils";

interface ProtectedAdminRouteProps {
  children: ReactNode;
  requiredRole?: AdminRole;
}

export const ProtectedAdminRoute = ({
  children,
  requiredRole = "admin",
}: ProtectedAdminRouteProps) => {
  const { data, isLoading } = usePortalAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  const user = data?.user;
  const role = data?.role;
  const mfaRequired = data?.mfaRequired;

  if (!user || !role || mfaRequired) {
    return <Navigate to="/auth" replace />;
  }

  if (requiredRole === "super_admin" && role !== "super_admin") {
    return <Navigate to="/admin" replace />;
  }

  return <>{children}</>;
};
