import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { useSelector } from "react-redux";
import { socket } from "../api/socket";
import { joinRoom } from "../api/room";
import { errorText } from "./roomErrors";
import "./landing.css";
import "./dashboard.css";
import "./room.css";

// How many slots the grid shows (matches MAX_PLAYERS on the server)
const GRID_SLOTS = 5;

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

  // ----- display only -----
  const myId = useSelector((state) => state.auth.user?.id);
  const iAmHost = Boolean(myId) && myId === hostId;
  const filled = players.length;
  let status;
  if (filled === 0) status = "Getting you onto the grid…";
  else if (filled === GRID_SLOTS) status = "The grid is full.";
  else if (iAmHost) status = "You're on pole. Send the code to your friends.";
  else status = `Waiting for ${host?.username ?? "the host"} to start the race.`;

  return (
    <div className="kr3 kr3-db kr3-rm">
      <header className="kr3-db-bar">
        <Link className="kr3-logo" to="/dashboard" aria-label="Keyrush dashboard">
          <span className="kr3-logo-mark" aria-hidden="true" />
          Keyrush
        </Link>
        <p className="kr3-rm-board">
          <span className="kr3-rm-board-label">Room</span>
          <strong className="kr3-rm-board-code">{params.roomCode}</strong>
        </p>
        <Link className="kr3-db-logout kr3-rm-leave" to="/lobby">
          Leave room
        </Link>
      </header>

      <main className="kr3-rm-scene">
        <div className="kr3-rm-sky">
          {/* one light per grid slot: it turns on when a racer takes the slot */}
          <div className="kr3-db-gantry kr3-rm-gantry" aria-hidden="true">
            {Array.from({ length: GRID_SLOTS }, (_, i) => (
              <span key={i} className={`kr3-rm-light${i < filled ? " is-on" : ""}`}>
                <i />
                <i />
              </span>
            ))}
          </div>
          <p className="kr3-rm-count" aria-live="polite">
            <strong>
              {filled} of {GRID_SLOTS}
            </strong>{" "}
            on the grid
          </p>
          <p className="kr3-rm-status">{status}</p>
        </div>

        <div className="kr3-rm-track">
          <span className="kr3-rm-startline" aria-hidden="true" />
          <ol className="kr3-rm-slots" aria-label="Starting grid">
            {Array.from({ length: GRID_SLOTS }, (_, i) => {
              const player = players[i];
              const isMe = player && player.id === myId;
              const isHost = player && player.id === hostId;
              return (
                <li
                  key={player ? player.id : `open-${i}`}
                  className={`kr3-rm-slot${player ? " is-taken" : ""}${isMe ? " is-you" : ""}`}
                >
                  <span className="kr3-rm-pos">P{i + 1}</span>
                  {player ? (
                    <span className="kr3-rm-car">
                      {isHost && <span className="kr3-rm-host">Host</span>}
                      <span className="kr3-rm-plate">{player.username}</span>
                      {isMe && <span className="kr3-sr">(you)</span>}
                    </span>
                  ) : (
                    <span className="kr3-rm-open">Open</span>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </main>

      {joinError && (
        <div className="kr3-rm-veil">
          <div
            className="kr3-rm-stop"
            role="alertdialog"
            aria-labelledby="rm-stop-title"
            aria-describedby="rm-stop-text"
          >
            <h1 id="rm-stop-title" className="kr3-rm-stop-title">
              You can't get into room {params.roomCode}.
            </h1>
            <p id="rm-stop-text" className="kr3-rm-stop-text">
              {errorText(joinError)}
            </p>
            <button className="kr3-lb-create" onClick={handleError} type="button">
              Back to the lobby
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlayerScreen;
