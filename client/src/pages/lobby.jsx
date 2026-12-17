import { useState } from "react";
import { useNavigate } from "react-router";
import { createRoom, joinRoom } from "../api/room";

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
    <div className="main-container">
      <label htmlFor="modeSelect">Mode</label>
      <select id="modeSelect" value={mode} onChange={(e) => setMode(e.target.value)}>
        <option value="code">Code</option>
        <option value="prose">Prose</option>
      </select>

      <button onClick={handleCreate} disabled={isCreating}>
        {isCreating === true ? "Creating" : "Create Room"}
      </button>
      {created && <div className="codeContainer">{created}</div>}
      {error && <div className="errorContainer">{error}</div>}

      <div className="join-Container">
        <form onSubmit={handleJoin}>
          <input
            type="text"
            placeholder="Enter your Room Code"
            value={typedCode}
            onChange={(e) => setTypedCode(e.target.value)}
          />
          {joinError && <p>{joinError}</p>}
          <button type="submit">Join</button>
        </form>
      </div>
    </div>
  );
};

export default Lobby;
