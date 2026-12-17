import { useState } from "react";
import { useNavigate, Link } from "react-router";
import { useSelector } from "react-redux";
import { createRoom, joinRoom } from "../api/room";
import { errorText } from "./roomErrors";
import "./landing.css";
import "./dashboard.css";
import "./room.css";

// Content for the two race types (design only)
const MODES = [
  {
    value: "prose",
    name: "Prose",
    about: "Everyday sentences. Pure speed.",
    sample: "The pit crew had the car turned around in under three seconds.",
  },
  {
    value: "code",
    name: "Code",
    about: "Real snippets. Brackets, semicolons and all.",
    sample: "const lap = (time) => Math.round(time * 100) / 100;",
  },
];

const Lobby = () => {
  const [mode, setMode] = useState("prose");
  const [created, setCreated] = useState(null);
  const [error, setError] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [typedCode, setTypedCode] = useState("");
  const navigate = useNavigate();
  const name = useSelector((state) => state.auth.user?.username) || "racer";

  const handleCreate = async () => {
    if (isCreating === true) return;
    try {
      setIsCreating(true);
      setError(null);
      setCreated(null);
      const data = await createRoom(mode);

      if (data.status === true) {
        setCreated(data.code);
        navigate(`/room/${data.code}`);
      } else {
        setError(data.error);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();

    setJoinError(null);

    if (typedCode.trim() === "") {
      setJoinError("Room Code is Empty");
      return;
    }

    const data = await joinRoom(typedCode.trim());
    if (data.status === false) {
      setJoinError(data.error);
    } else {
      navigate(`/room/${typedCode.trim()}`);
    }
  };

  return (
    <div className="kr3 kr3-db kr3-lb">
      <header className="kr3-db-bar">
        <Link className="kr3-logo" to="/dashboard" aria-label="Keyrush dashboard">
          <span className="kr3-logo-mark" aria-hidden="true" />
          Keyrush
        </Link>
        <span className="kr3-db-chip-plate">{name}</span>
      </header>

      <main className="kr3-lb-scene">
        {/* Left: start a new room */}
        <section className="kr3-lb-start" aria-labelledby="lb-start-title">
          <h1 id="lb-start-title" className="kr3-lb-title">
            Line up a race.
          </h1>
          <p className="kr3-lb-lead">
            Pick a race type, create the room, and send the code to your friends.
          </p>

          <fieldset className="kr3-lb-modes">
            <legend className="kr3-sr">Race type</legend>
            {MODES.map((m) => (
              <label key={m.value} className={`kr3-lb-mode${mode === m.value ? " is-on" : ""}`}>
                <input
                  className="kr3-sr"
                  type="radio"
                  name="mode"
                  value={m.value}
                  checked={mode === m.value}
                  onChange={(e) => setMode(e.target.value)}
                />
                <span className="kr3-lb-mode-name">{m.name}</span>
                <span className="kr3-lb-mode-about">{m.about}</span>
                <span className={`kr3-lb-mode-sample is-${m.value}`} aria-hidden="true">
                  {m.sample}
                </span>
              </label>
            ))}
          </fieldset>

          <div className="kr3-lb-go">
            <button
              className="kr3-lb-create"
              onClick={handleCreate}
              disabled={isCreating}
              type="button"
            >
              {isCreating === true ? "Creating room…" : "Create room"}
            </button>
            {created && (
              <p className="kr3-lb-made" role="status">
                Room {created} is ready.
              </p>
            )}
          </div>
          {error && (
            <p className="kr3-lb-error" role="alert">
              {errorText(error)}
            </p>
          )}
        </section>

        {/* Right: the pit board, for joining with a code */}
        <section className="kr3-lb-pit" aria-labelledby="lb-join-title">
          <form className="kr3-lb-board" onSubmit={handleJoin}>
            <h2 id="lb-join-title" className="kr3-lb-board-title">
              Got a code?
            </h2>
            <label className="kr3-sr" htmlFor="lb-code">
              Room code, 5 digits
            </label>
            <input
              id="lb-code"
              className="kr3-lb-code"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={5}
              aria-describedby={joinError ? "lb-join-error" : undefined}
              aria-invalid={joinError ? true : undefined}
              value={typedCode}
              onChange={(e) => setTypedCode(e.target.value)}
            />
            <button className="kr3-lb-join" type="submit">
              Join room
            </button>
          </form>
          <span className="kr3-lb-pole" aria-hidden="true" />
          {joinError && (
            <p id="lb-join-error" className="kr3-lb-error is-pit" role="alert">
              {errorText(joinError)}
            </p>
          )}
        </section>
      </main>
    </div>
  );
};

export default Lobby;
