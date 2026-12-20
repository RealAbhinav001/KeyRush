import { useSelector } from "react-redux";
import Page from "../components/Page";
import { useView } from "../game/stage";
import Lobby from "./lobby";
import { logOut } from "../api/auth";
import { signedOut } from "../features/auth/authSlice";
import { useDispatch } from "react-redux";
import { useState } from "react";

// Design only: greet people by their own clock.
const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 5 || hour >= 17) return "Good evening";
  return hour < 12 ? "Good morning" : "Good afternoon";
};

const Dashboard = () => {
  useView("home");
  const username = useSelector((state) => state.auth.user?.username);
  const name = username || "racer";
  const dispatch = useDispatch();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClick = async () => {
    if (isSubmitting) return;
    try {
      setIsSubmitting(true);

      await logOut();
    } catch {
      // Sign out on this device even if the server can't be reached
    } finally {
      dispatch(signedOut());
      setIsSubmitting(false);
    }
  };

  return (
    <Page
      home="/dashboard"
      action={
        <button className="kr-link" onClick={handleClick} disabled={isSubmitting} type="button">
          Log out
        </button>
      }
    >
      <h1>
        {greeting()}, {name}.
      </h1>
      <Lobby />
    </Page>
  );
};

export default Dashboard;
