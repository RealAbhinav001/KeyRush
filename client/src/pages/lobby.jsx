import { useState } from "react";
import { createRoom } from "../api/room";

const Lobby = () => {
  const [mode, setMode] = useState("prose");
  const [code, setCode] = useState(null);
  const [error, setError] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (isCreating === true) return;
    try {
      setIsCreating(true);
      setError(null);
      setCode(null);
      const data = await createRoom(mode);

      if (data.status === true) {
        setCode(data.code);
      } else {
        setError(data.error);
      }
    } finally {
      setIsCreating(false);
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
      {code && <div className="codeContainer">{code}</div>}
      {error && <div className="errorContainer">{error}</div>}
    </div>
  );
};

export default Lobby;
