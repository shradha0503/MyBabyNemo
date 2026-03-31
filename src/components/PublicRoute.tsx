import { type ReactNode } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import AuthLoadingSpinner from "./AuthLoadingSpinner";

interface PublicRouteProps {
  children: ReactNode;
}

export default function PublicRoute({ children }: PublicRouteProps) {
  const { user, loading } = useAuth();
  const [searchParams] = useSearchParams();

  if (loading) return <AuthLoadingSpinner />;

  if (user) {
    const redirectTo = searchParams.get("redirectTo");
    // Only allow relative paths (starts with "/" but not "//") to prevent open-redirect attacks
    const isSafeRelative =
      redirectTo !== null &&
      redirectTo.startsWith("/") &&
      !redirectTo.startsWith("//");
    const destination = isSafeRelative ? redirectTo : "/dashboard";
    return <Navigate to={destination} replace />;
  }

  return <>{children}</>;
}
