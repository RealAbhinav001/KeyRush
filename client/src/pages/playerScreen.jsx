import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { socket } from "../api/socket";
import { joinRoom, startRace, getClockOffset, sendProgress, raceAgain } from "../api/room";

import { useSelector } from "react-redux";
import RaceCar from "./raceCar";
import { errorText } from "./roomErrors";
import "./landing.css";
import "./dashboard.css";
import "./room.css";

const GRID_SLOTS = 5;
const TICK_MS = 100;
const PROGRESS_MS = 1000;
// car colours by lane; your own car is always purple
const LIVERIES = ["#f5b700", "#38bdf8", "#ff7a1a", "#2dd4a7", "#f472b6"];

const PlayerScreen = () => {
  const [players, setPlayers] = useState([]);
  const [hostId, setHostId] = useState(null);
  const [joinError, setJoinError] = useState(null);
  const [raceError, setRaceError] = useState(null);
  const [raceStart, setRaceStart] = useState(false);
  const [passage, setPassage] = useState(null);
  const [startAt, setStartAt] = useState(null);
  const [offsetTime, setOffSetTime] = useState(null);
  const [remainingTime, setRemainingTime] = useState(null);
  const [userText, setUserText] = useState("");
  const [tryAgain, setTryAgain] = useState(false);
  const params = useParams();
  const navigate = useNavigate();
  const textRef = useRef(null);
  const countRef = useRef(0);
  const mistakeRef = useRef(0);

  const userId = useSelector((state) => state.auth.user?.id);

  const correctCount = [...userText].filter((p, index) => p === passage.text[index]).length;

  useEffect(() => {
    const roomUpdated = (details) => {
      setPlayers(details.players);
      setHostId(details.hostId);
    };

    socket.on("room_updated", roomUpdated);

    const handleRace = (detail) => {
      setPassage(detail.passage);
      setStartAt(detail.startAt);
    };

    const handleReset = () => {
      setPassage(null);
      setStartAt(null);
      setRemainingTime(null);
      setUserText("");
      setRaceError(null);
      mistakeRef.current = 0;
    };

    socket.on("race_starting", handleRace);
    socket.on("race_reset", handleReset);

    const joiningRoom = async () => {
      setJoinError(null);
      const data = await joinRoom(params.roomCode);
      if (data.status === true) {
        const time = await getClockOffset();
        setOffSetTime(time);
      }

      if (data.status === false) {
        setJoinError(data.error);
      }
    };

    joiningRoom();

    return () => {
      socket.emit("leave_room");
      socket.off("room_updated", roomUpdated);
      socket.off("race_starting", handleRace);
      socket.off("race_reset", handleReset);
    };
  }, [params.roomCode]);

  useEffect(() => {
    if (!startAt) return;

    const intervalRef = setInterval(() => {
      const time = Date.now();

      const startTime = time + offsetTime;

      const timeLeft = Math.ceil((startAt - startTime) / 1000);
      if (timeLeft <= 0) {
        setRemainingTime(0);
        clearInterval(intervalRef);
      } else {
        setRemainingTime(timeLeft);
      }
    }, TICK_MS);

    return () => {
      clearInterval(intervalRef);
    };
  }, [startAt, offsetTime]);

  useEffect(() => {
    if (remainingTime !== 0) {
      return;
    }

    textRef.current.focus();
  }, [remainingTime]);

  useEffect(() => {
    countRef.current = correctCount;
  }, [correctCount]);

  useEffect(() => {
    if (!passage) {
      return;
    }

    if (correctCount !== passage.text.length) {
      return;
    }

    sendProgress(correctCount, mistakeRef.current);
  }, [passage, correctCount]);

  useEffect(() => {
    if (remainingTime !== 0) {
      return;
    }

    const statusInterval = setInterval(() => {
      sendProgress(countRef.current, mistakeRef.current);
    }, PROGRESS_MS);

    return () => clearInterval(statusInterval);
  }, [remainingTime]);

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

  const handleType = (e) => {
    const value = e.target.value;
    const position = value.length - 1;
    if (value[position] !== passage.text[position] && value.length > userText.length) {
      mistakeRef.current = mistakeRef.current + 1;
    }
    setUserText(value);
  };

  const handleRaceAgain = async () => {
    if (tryAgain) return;

    try {
      setTryAgain(true);
      setRaceError(null);
      const data = await raceAgain();
      if (data.status === false) {
        setRaceError(data.error);
      }
    } finally {
      setTryAgain(false);
    }
  };

  const finishPlayers = players
    .filter((play) => play.finishTime !== null)
    .sort((a, b) => a.finishTime - b.finishTime);

  // ----- display only -----
  const iAmHost = Boolean(userId) && userId === hostId;
  const filled = players.length;
  const isCounting = Boolean(passage) && remainingTime !== 0;
  const isRacing = Boolean(passage) && remainingTime === 0;
  // waiting: one light per racer. Counting: the pairs fill from the outside in. GO: all out.
  const isLit = (i) => {
    if (isRacing) return false;
    if (isCounting) return remainingTime !== null && Math.abs(i - 2) >= remainingTime - 1;
    return i < filled;
  };
  const liveryOf = (id) => LIVERIES[players.findIndex((p) => p.id === id) % LIVERIES.length];
  const myPlace = finishPlayers.findIndex((play) => play.id === userId) + 1;
  let nextText = null;
  if (myPlace > 0 && finishPlayers.length < players.length)
    nextText = "Waiting for the others to finish.";
  else if (myPlace > 0 && !iAmHost)
    nextText = `Waiting for ${host?.username ?? "the host"} to start another race.`;
  let resultTitle = "Already home";
  if (myPlace === 1) resultTitle = players.length > 1 ? "You win!" : "You made it!";
  else if (myPlace > 1) resultTitle = `You finished P${myPlace}`;
  const wordCount = passage ? passage.text.trim().split(/\s+/).length : 0;
  let status;
  if (isRacing) status = "Lights out.";
  else if (isCounting) status = "Hands on the keys. Go when the lights go out.";
  else if (filled === 0) status = "Getting you onto the grid…";
  else if (iAmHost) status = "You're on pole. Start when your friends are in.";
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

      <main
        className={`kr3-rm-scene${isRacing ? " is-racing" : ""}${isCounting ? " is-counting" : ""}`}
      >
        <div className="kr3-rm-sky">
          <div className="kr3-db-gantry kr3-rm-gantry" aria-hidden="true">
            {Array.from({ length: GRID_SLOTS }, (_, i) => (
              <span key={i} className={`kr3-rm-light${isLit(i) ? " is-on" : ""}`}>
                <i />
                <i />
              </span>
            ))}
          </div>
          {passage ? (
            <p className="kr3-rm-clock" role="timer" aria-live="assertive">
              <span key={remainingTime} className={isRacing ? "is-go" : ""}>
                {isRacing ? "GO" : remainingTime}
              </span>
            </p>
          ) : (
            <p className="kr3-rm-count" aria-live="polite">
              <strong>
                {filled} of {GRID_SLOTS}
              </strong>{" "}
              on the grid
            </p>
          )}
          <p className="kr3-rm-status">{status}</p>

          <div className="kr3-rm-start">
            {userId === hostId && !passage?.text && (
              <button
                className="kr3-lb-create kr3-rm-go"
                onClick={handleStartRace}
                disabled={raceStart}
                type="button"
              >
                {raceStart ? "Starting…" : "Start the race"}
              </button>
            )}
            {raceError && (
              <p className="kr3-lb-error" role="alert">
                {errorText(raceError)}
              </p>
            )}
          </div>
        </div>

        {passage && remainingTime === 0 ? (
          <section
            className={`kr3-rm-race${myPlace > 0 ? " is-done" : ""}`}
            aria-labelledby="rm-race-title"
            data-start-at={startAt}
          >
            <ol className="kr3-rm-lanes" aria-label="Race track">
              {players.map((play) => {
                const done = play.correctCount / passage.text.length;
                const place = done === 1 ? " is-home" : done > 0 ? " is-moving" : "";
                return (
                  <li
                    key={play.id}
                    className={`kr3-rm-lane${place}${play.id === userId ? " is-you" : ""}`}
                    style={{ "--done": done, "--livery": liveryOf(play.id) }}
                  >
                    <span className="kr3-rm-tower">
                      <span className="kr3-rm-driver">{play.username}</span>
                      <span className="kr3-rm-pct">{Math.floor(done * 100)}%</span>
                    </span>
                    <span className="kr3-rm-run">
                      <span className="kr3-rm-racer">
                        <RaceCar />
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
            <header className="kr3-rm-race-head">
              <h2 id="rm-race-title" className="kr3-rm-race-title">
                Your passage
              </h2>
              <span className="kr3-rm-race-mode">{passage.mode}</span>
              <span className="kr3-rm-race-len">{wordCount} words</span>
            </header>
            <label className="kr3-rm-typing">
              <textarea
                className="kr3-rm-keys"
                maxLength={passage.text.length}
                value={userText}
                onChange={handleType}
                ref={textRef}
                aria-label="Type the passage"
                aria-describedby="rm-passage-text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
              />
              <span
                className={`kr3-rm-passage${passage.mode === "code" ? " is-code" : ""}`}
                aria-hidden="true"
              >
                {[...passage.text].map((p, index) => {
                  let cls;
                  if (userText[index] === undefined) {
                    cls = "";
                  } else if (p === userText[index]) {
                    cls = "is-right";
                  } else {
                    cls = "is-wrong";
                  }

                  return (
                    <span
                      key={index}
                      className={`${cls}${index === userText.length ? " is-next" : ""}${p === "\n" ? " is-enter" : ""}`}
                    >
                      {p}
                    </span>
                  );
                })}
              </span>
              <span className="kr3-rm-refocus" aria-hidden="true">
                Click here to keep typing
              </span>
            </label>
            <p id="rm-passage-text" className="kr3-sr">
              {passage.text}
            </p>
            {finishPlayers.length > 0 && (
              <div className="kr3-rm-result" aria-live="polite">
                <header className="kr3-rm-result-head">
                  <h2 className="kr3-rm-result-title">{resultTitle}</h2>
                  <p className="kr3-rm-result-count">
                    {finishPlayers.length} of {players.length} finished
                  </p>
                </header>
                <ol className="kr3-rm-table">
                  {finishPlayers.map((play, index) => (
                    <li
                      key={play.id}
                      className={`kr3-rm-row${index === 0 ? " is-first" : ""}${play.id === userId ? " is-you" : ""}`}
                      style={{ "--livery": liveryOf(play.id) }}
                    >
                      <span className="kr3-rm-place">{index + 1}</span>
                      <span className="kr3-rm-name">{play.username}</span>
                      <span className="kr3-rm-stat">
                        <b>{(play.finishTime / 1000).toFixed(1)}</b> sec
                      </span>
                      <span className="kr3-rm-stat is-wpm">
                        <b>{play.wpm}</b> WPM
                      </span>
                      <span className="kr3-rm-stat">
                        <b>{play.accuracy}%</b> accuracy
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="kr3-rm-next">
                  {userId === hostId && players.every((play) => play.finishTime !== null) && (
                    <button
                      className="kr3-lb-create kr3-rm-go"
                      onClick={handleRaceAgain}
                      disabled={tryAgain}
                      type="button"
                    >
                      {tryAgain ? "Clearing the track…" : "Race again"}
                    </button>
                  )}
                  {nextText && <p className="kr3-rm-next-text">{nextText}</p>}
                  {raceError && (
                    <p className="kr3-lb-error" role="alert">
                      {errorText(raceError)}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>
        ) : (
          <div className="kr3-rm-track">
            <span className="kr3-rm-startline" aria-hidden="true" />
            <ol className="kr3-rm-slots" aria-label="Starting grid">
              {Array.from({ length: GRID_SLOTS }, (_, i) => {
                const player = players[i];
                const isMe = player && player.id === userId;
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
        )}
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
