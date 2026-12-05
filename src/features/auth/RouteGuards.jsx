import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./useAuth";

function FullPageLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-page text-ink">
      <div className="size-10 animate-spin rounded-full border-4 border-line border-t-cyan-500" />
    </div>
  );
}

// Dashboard pages: send guests to /login and remember where they were going.
export function ProtectedRoute() {
  const { status } = useAuth();
  const location = useLocation();

  if (status === "checking") return <FullPageLoader />;
  if (status === "guest") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Outlet />;
}

// Login page: someone already signed in goes straight to the dashboard.
export function GuestRoute() {
  const { status } = useAuth();

  if (status === "checking") return <FullPageLoader />;
  if (status === "authenticated") return <Navigate to="/dashboard" replace />;
  return <Outlet />;
}
