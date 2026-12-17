import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { socket } from "../api/socket";
import { joinRoom } from "../api/room";

const PlayerScreen = () => {
  const [players, setPlayers] = useState([]);
  const [hostId, setHostId] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const params = useParams();
  const navigate = useNavigate();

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
    </div>
  );
};

export default PlayerScreen;
