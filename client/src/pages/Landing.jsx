import { useEffect, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { Link } from "react-router";
import { getHealth } from "../api/health";
import Page from "../components/Page";
import { useView } from "../game/stage";
import "./landing.css";

const FALLBACK_ERROR = "Can't reach the server. Try again.";

const Landing = () => {
  useView("title");
  const isSignedIn = useSelector((state) => state.auth.status === "authenticated");
  const start = isSignedIn ? "/dashboard" : "/signup";
  // One state, three possible shapes — impossible combinations can't exist.
  const [health, setHealth] = useState({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    const loadHealth = async () => {
      try {
        const data = await getHealth({ signal: controller.signal });
        setHealth({ status: "ok", data });
      } catch (error) {
        if (axios.isCancel(error)) return; // we cancelled it ourselves
        setHealth({
          status: "error",
          message: error.response?.data?.error ?? FALLBACK_ERROR,
        });
      }
    };

    loadHealth();

    return () => controller.abort();
  }, []);

  return (
    <Page>
      <h1>Type to drive.</h1>
      <p className="kr-lede">
        Every right letter pushes your car forward. Stop typing, and they pass you.
      </p>
      <div className="kr-acts">
        <Link className="kr-btn" to={start}>
          Start racing
        </Link>
        {!isSignedIn && (
          <Link className="kr-btn is-dark" to="/login">
            Log in
          </Link>
        )}
      </div>
      <footer className="kr-ld-foot">
        <span>
          {health.status === "ok" && "Server online"}
          {health.status === "error" && "Server offline"}
          {health.status === "loading" && "Checking server"}
        </span>
        <a className="kr-link" href="https://github.com/RealAbhinav001/KeyRush">
          GitHub
        </a>
      </footer>
    </Page>
  );
};

export default Landing;
