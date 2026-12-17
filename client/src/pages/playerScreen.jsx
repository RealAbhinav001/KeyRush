import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { socket } from "../api/socket";
import { joinRoom, startRace } from "../api/room";
import { useSelector } from "react-redux";

const PlayerScreen = () => {
  const [players, setPlayers] = useState([]);
  const [hostId, setHostId] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const [raceError, setRaceError] = useState(null);
  const [raceStart, setRaceStart] = useState(false);
  const params = useParams();
  const navigate = useNavigate();

  const userId = useSelector((state) => state.auth.user?.id);

  useEffect(() => {
    const roomUpdated = (details) => {
      setPlayers(details.players);
      setHostId(details.hostId);
    };

    socket.on("room_updated", roomUpdated);

    const joiningRoom = async () => {
      setJoinError(null);
      const data = await joinRoom(params.roomCode);
      if (data.status === false) {
        setJoinError(data.error);
      }
    };

    joiningRoom();

    return () => {
      socket.emit("leave_room");
      socket.off("room_updated", roomUpdated);
    };
  }, [params.roomCode]);

  const host = players.find((player) => player.id === hostId);

  const handleError = () => {
    navigate("/lobby");
  };

  const handleStartRace = async () => {
    if (raceStart) return;

    try {
      setRaceStart(true);
      setRaceError(null);
      const data = await startRace();
      if (data.status === false) {
        setRaceError(data.error);
      }
    } finally {
      setRaceStart(false);
    }
  };
  return (
    <div className="main-container">
      {joinError && (
        <div className="error-container">
          <p>{joinError}</p>
          <button onClick={handleError}>Lobby Page</button>
        </div>
      )}

      <div className="players-container">
        {players.map((player) => (
          <div className="player-container" key={player.id}>
            <p>{player.username}</p>
          </div>
        ))}
      </div>
      <div className="host-container">{host?.username}</div>

      <div className="start-container">
        {raceError && <p>{raceError}</p>}
        {userId === hostId && <button onClick={handleStartRace}>Start</button>}
      </div>
    </div>
  );
};

export default PlayerScreen;
