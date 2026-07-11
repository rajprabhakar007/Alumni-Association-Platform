import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";
import { fetchUser } from "../app/userSlice";

function ProtectedRoute() {
  const dispatch = useDispatch();
  const { user, loading, isInitialized } = useSelector((state) => state.user);

  useEffect(() => {
    if (!isInitialized && !loading) {
      dispatch(fetchUser());
    }
  }, [dispatch, isInitialized, loading]);

  if (loading || !isInitialized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="rounded-md border bg-card px-6 py-4 text-sm text-muted-foreground shadow-sm">
          Checking your EchoAlma session...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
