import { useSelector } from "react-redux";
import { Navigate, useLocation, Outlet } from "react-router";

const ProtectedRoute = () => {
  const status = useSelector((state) => state.auth.status);
  const location = useLocation();

  if (status === "checking") {
    return null;
  } else if (status === "unauthenticated") {
    return <Navigate to="/login" replace state={{ from: location }} />;
  } else {
    return <Outlet />;
  }
};

export default ProtectedRoute;
