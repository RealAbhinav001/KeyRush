import { Navigate, Route, Routes } from "react-router";
import Landing from "../pages/Landing";
import SignUp from "../pages/signup";
import LogIn from "../pages/logIn";
import Dashboard from "../pages/dashboard";
import NotFound from "../pages/notFound";
import ProtectedRoute from "../components/ProtectedRoute";
import PlayerScreen from "../pages/playerScreen";

const AppRoutes = () => {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route path="/signup" element={<SignUp />} />

      <Route path="/login" element={<LogIn />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        {/* the lobby is a part of the dashboard now */}
        <Route path="/lobby" element={<Navigate to="/dashboard" replace />} />
        <Route path={`/room/:roomCode`} element={<PlayerScreen />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
};

export default AppRoutes;
