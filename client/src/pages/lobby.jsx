import { useState } from "react";
import { useNavigate } from "react-router";
import { createRoom, joinRoom } from "../api/room";
import { errorText } from "./roomErrors";
import "./lobby.css";

// Content for the two race types (design only)
const MODES = [
  { value: "prose", name: "Prose", about: "Everyday sentences" },
  { value: "code", name: "Code", about: "Real snippets" },
];

// The panel on the home page: open a room, or join one.
const Lobby = () => {
  const [mode, setMode] = useState("prose");
  const [created, setCreated] = useState(null);
  const [error, setError] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [typedCode, setTypedCode] = useState("");
  const navigate = useNavigate();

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
    <div className="kr-panel kr-lb">
      <fieldset>
        <legend className="kr-sr">Race type</legend>
        {MODES.map((m) => (
          <label key={m.value}>
            <input
              className="kr-sr"
              type="radio"
              name="mode"
              value={m.value}
              checked={mode === m.value}
              onChange={(e) => setMode(e.target.value)}
            />
            <span>
              <b>{m.name}</b>
              {m.about}
            </span>
          </label>
        ))}
      </fieldset>
      <button className="kr-btn" onClick={handleCreate} disabled={isCreating} type="button">
        {isCreating === true ? "Opening…" : "Open a room"}
      </button>
      {created && (
        <p className="kr-sr" role="status">
          Room {created} is ready.
        </p>
      )}
      {error && (
        <p className="kr-error" role="alert">
          {errorText(error)}
        </p>
      )}

      <form onSubmit={handleJoin}>
        <label htmlFor="lb-code">Got a room code?</label>
        <div>
          <input
            id="lb-code"
            className="kr-input"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            maxLength={5}
            placeholder="5 digits"
            aria-describedby={joinError ? "lb-join-error" : undefined}
            aria-invalid={joinError ? true : undefined}
            value={typedCode}
            onChange={(e) => setTypedCode(e.target.value)}
          />
          <button className="kr-btn is-dark" type="submit">
            Join
          </button>
        </div>
        {joinError && (
          <p id="lb-join-error" className="kr-error" role="alert">
            {errorText(joinError)}
          </p>
        )}
      </form>
    </div>
  );
};

export default Lobby;
