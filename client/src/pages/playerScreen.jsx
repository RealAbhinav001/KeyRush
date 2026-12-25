import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { socket } from "../api/socket";
import { joinRoom, startRace, getClockOffset, sendProgress, raceAgain } from "../api/room";
import { wordPerMinutes } from "../utils/wpm.js";
import { calculateAccuracy } from "../utils/accuracy.js";

import { useSelector } from "react-redux";
import Page from "../components/Page";
import TrackMap from "../game/TrackMap";
import { PAINT } from "../game/livery";
import { setStage } from "../game/stage";
import { FINISH } from "../game/track";
import { useLive } from "../game/useLive";
import { useSlots } from "../game/useSlots";
import { errorText } from "./roomErrors";
import "./room.css";

const GRID_SLOTS = 5;
const TICK_MS = 100;
const PROGRESS_MS = 1000;

// what the 3D camera shows in each part of the race
const VIEWS = { wait: "room", count: "grid", race: "race", done: "done" };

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
  const [reconnecting, setReconnecting] = useState(false);
  const [wpm, setWPM] = useState(0);
  const [accuracy, setAccuracy] = useState(100);
  const params = useParams();
  const navigate = useNavigate();
  const textRef = useRef(null);
  const countRef = useRef(0);
  const mistakeRef = useRef(0);
  const startRef = useRef(null);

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
      setAccuracy(100);
      setWPM(0);
    };

    const handleWifi = async () => {
      setJoinError(null);

      const data = await joinRoom(params.roomCode);
      if (data.status === false) {
        setJoinError(data.error);
        setReconnecting(false);
        return;
      }

      if (data.startAt === startRef.current) {
        sendProgress(countRef.current, mistakeRef.current);
        setReconnecting(false);
      }

      if (data.startAt !== startRef.current) {
        handleReset();
        setPassage(data.passage);
        setStartAt(data.startAt);
        setReconnecting(false);
      }
    };

    const handleDisconnect = () => {
      setReconnecting(true);
    };

    socket.io.on("reconnect", handleWifi);

    socket.on("race_starting", handleRace);
    socket.on("race_reset", handleReset);
    socket.on("disconnect", handleDisconnect);

    const joiningRoom = async () => {
      setJoinError(null);
      const data = await joinRoom(params.roomCode);
      if (data.status === true) {
        if (data.passage && data.startAt) {
          setPassage(data.passage);
          setStartAt(data.startAt);
          setUserText(data.passage.text.slice(0, data.correctCount));
          mistakeRef.current = data.mistakes;
        }
        const time = await getClockOffset();
        setOffSetTime(time);
      }

      if (data.status === false) {
        setJoinError(data.error);
      }
    };

    joiningRoom();

    return () => {
      if (window.location.pathname !== `/room/${params.roomCode}`) {
        socket.emit("leave_room");
      }
      socket.off("room_updated", roomUpdated);
      socket.off("race_starting", handleRace);
      socket.off("race_reset", handleReset);
      socket.io.off("reconnect", handleWifi);
      socket.off("disconnect", handleDisconnect);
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

    textRef.current?.focus();
    textRef.current?.setSelectionRange(textRef.current.value.length, textRef.current.value.length);
  }, [remainingTime]);

  useEffect(() => {
    countRef.current = correctCount;
  }, [correctCount]);

  useEffect(() => {
    startRef.current = startAt;
  }, [startAt]);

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

  useEffect(() => {
    if (remainingTime !== 0) {
      return;
    }

    const countInterval = setInterval(() => {
      const time = Date.now() + offsetTime - startAt;

      const words = wordPerMinutes(countRef.current, time);
      const acc = calculateAccuracy(countRef.current, mistakeRef.current);
      setWPM(words);
      setAccuracy(acc);
    }, PROGRESS_MS);

    return () => clearInterval(countInterval);
  }, [offsetTime, startAt, remainingTime]);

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
  // display only: long texts scroll along, so the next letter is always in view
  const panelRef = useRef(null);
  useEffect(() => {
    const panel = panelRef.current;
    const next = panel?.querySelector(".is-next");
    if (!next) return;
    const gap = next.getBoundingClientRect().top - panel.getBoundingClientRect().top;
    panel.scrollTop += gap - panel.clientHeight * 0.4;
  }, [userText, passage]);

  const isCounting = Boolean(passage) && remainingTime !== 0;
  const isRacing = Boolean(passage) && remainingTime === 0;
  // your own lane follows every key; the others arrive from the server once per second
  const progressOf = (play) => {
    if (!passage) return 0;
    const count =
      play.id === userId ? Math.max(correctCount, play.correctCount) : play.correctCount;
    return count / passage.text.length;
  };
  const myPlace = finishPlayers.findIndex((play) => play.id === userId) + 1;
  let nextText = null;
  if (myPlace > 0 && finishPlayers.length < players.length)
    nextText = "Waiting for the others to finish.";
  else if (myPlace > 0 && !iAmHost)
    nextText = `Waiting for ${host?.username ?? "the host"} to start another race.`;
  let phase = "wait";
  if (isCounting) phase = "count";
  else if (isRacing) phase = myPlace > 0 ? "done" : "race";

  let status;
  if (filled === 0) status = "Joining the room…";
  else if (!iAmHost) status = `Waiting for ${host?.username ?? "the host"} to start the race.`;
  else if (filled === 1) status = "Send this code to your friends, or race alone.";
  else status = "Start when everyone is here.";

  const slots = useSlots(players, userId);
  const nameOf = (play) => (play.id === userId ? "You" : play.username);
  const placeOf = (play) => finishPlayers.findIndex((done) => done.id === play.id);
  const cars = players.map((play) => ({
    id: play.id,
    slot: slots[play.id],
    name: nameOf(play),
    isYou: play.id === userId,
    done: isRacing ? progressOf(play) : 0,
    place: placeOf(play) === -1 ? null : placeOf(play),
  }));

  // who is in front: first everyone who has finished, then everyone still on the road
  const live = useLive(phase === "race");
  const metresOf = (car) => live[car.slot] ?? car.done * FINISH;
  const order = [...cars].sort(
    (a, b) => (a.place ?? GRID_SLOTS) - (b.place ?? GRID_SLOTS) || metresOf(b) - metresOf(a),
  );
  const myCar = cars.find((car) => car.isYou);
  const myPosition = order.indexOf(myCar) + 1;
  const gapTo = (car) => {
    if (car.isYou || !isRacing) return "";
    if (car.place !== null) return "Finished";
    const metres = Math.round(metresOf(car) - (myCar ? metresOf(myCar) : 0));
    return `${metres > 0 ? "+" : ""}${metres} m`;
  };

  // three, two, one: the lights fill from the outside in, and go out at the start
  const lights = Array.from(
    { length: GRID_SLOTS },
    (_, i) => isCounting && remainingTime !== null && Math.abs(i - 2) >= remainingTime - 1,
  );

  // the 3D game shows what this page knows
  const mirrorRef = useRef(null);
  useEffect(() => {
    setStage({ view: VIEWS[phase], cars, lights, mirror: mirrorRef.current });
  });
  useEffect(() => () => setStage({ mirror: null }), []);

  // a wrong key shakes the car
  const last = userText.length - 1;
  const isLastWrong = last >= 0 && userText[last] !== passage?.text[last];
  useEffect(() => {
    if (isLastWrong) setStage({ jolt: 1 });
  }, [isLastWrong, last]);

  const rival = finishPlayers[myPlace === 1 ? 1 : myPlace - 2];
  let resultText = "You crossed the line.";
  if (myPlace > 0 && rival) {
    const gap = Math.abs(rival.finishTime - finishPlayers[myPlace - 1].finishTime) / 1000;
    resultText =
      myPlace === 1
        ? `You won, ${gap.toFixed(1)} seconds ahead of ${rival.username}.`
        : `You finished ${gap.toFixed(1)} seconds behind ${rival.username}.`;
  } else if (myPlace === 1 && players.length > 1) resultText = "You won.";
  const table = order.map((car) => players.find((play) => play.id === car.id));

  const raceAlert = raceError && (
    <p className="kr-error" role="alert">
      {errorText(raceError)}
    </p>
  );
  const leave = (
    <Link className="kr-link" to="/lobby">
      Leave room
    </Link>
  );

  const signal = reconnecting && (
    <p className="kr-signal" role="status">
      {phase === "race" ? "Reconnecting. Keep typing." : "Reconnecting…"}
    </p>
  );

  if (joinError)
    return (
      <Page home="/dashboard">
        <div role="alert">
          <h1 className="kr-rm-stop">You can&apos;t get into room {params.roomCode}.</h1>
          <p className="kr-lede">{errorText(joinError)}</p>
        </div>
        <div className="kr-acts">
          <button className="kr-btn" onClick={handleError} type="button">
            Back home
          </button>
        </div>
      </Page>
    );

  if (phase === "wait")
    return (
      <Page home="/dashboard" action={leave}>
        {signal}
        <h1>
          <span className="kr-rm-label">Room code</span>
          <span className="kr-rm-code">{params.roomCode}</span>
        </h1>
        <p aria-live="polite">{status}</p>
        <ul className="kr-sr" aria-label="Players in this room">
          {players.map((play) => (
            <li key={play.id}>
              {play.username}
              {play.id === hostId && ", host"}
            </li>
          ))}
        </ul>
        {raceAlert}
        {userId === hostId && filled > 0 && (
          <div className="kr-acts">
            <button className="kr-btn" onClick={handleStartRace} disabled={raceStart} type="button">
              {raceStart ? "Starting…" : "Start the race"}
            </button>
          </div>
        )}
      </Page>
    );

  if (phase === "done")
    return (
      <Page home="/dashboard" action={leave}>
        {signal}
        <h1 className="kr-rm-result">P{myPlace}</h1>
        <p className="kr-rm-how" aria-live="polite">
          {resultText}
        </p>
        <table className="kr-rm-table">
          <thead>
            <tr>
              <th scope="col">
                <span className="kr-sr">Place</span>
              </th>
              <th scope="col">Driver</th>
              <th scope="col">WPM</th>
              <th scope="col">Time</th>
              <th scope="col">Accuracy</th>
            </tr>
          </thead>
          <tbody>
            {table.map((play, index) => (
              <tr
                key={play.id}
                className={play.id === userId ? "is-you" : ""}
                style={{ "--c": PAINT[slots[play.id]] }}
              >
                <td>{index + 1}</td>
                <th scope="row">{nameOf(play)}</th>
                {play.finishTime === null ? (
                  <td colSpan={3}>Still racing, {Math.floor(progressOf(play) * 100)}%</td>
                ) : (
                  <>
                    <td>{play.wpm}</td>
                    <td>{(play.finishTime / 1000).toFixed(1)} s</td>
                    <td>{play.accuracy}%</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {nextText && <p className="kr-rm-next">{nextText}</p>}
        {raceAlert}
        {userId === hostId && players.every((play) => play.finishTime !== null) && (
          <div className="kr-acts">
            <button className="kr-btn" onClick={handleRaceAgain} disabled={tryAgain} type="button">
              {tryAgain ? "One moment…" : "Race again"}
            </button>
          </div>
        )}
      </Page>
    );

  return (
    <Page home="/dashboard" action={leave} className={`kr-rm is-${phase}`}>
      <h1 className="kr-sr">Race</h1>
      <ol className="kr-tower" aria-label="Positions">
        {cars.map((car) => (
          <li
            key={car.id}
            className={car.isYou ? "is-you" : ""}
            style={{ "--c": PAINT[car.slot], "--row": order.indexOf(car) }}
          >
            <b>{order.indexOf(car) + 1}</b>
            <i />
            <span>{car.name}</span>
            <small>{gapTo(car)}</small>
          </li>
        ))}
      </ol>
      <TrackMap cars={cars} />
      {isRacing && players.length > 1 && (
        <div className="kr-mirror" ref={mirrorRef} aria-hidden="true" />
      )}

      <div className="kr-dash">
        {signal}
        {isCounting ? (
          <p className="kr-big" role="timer" aria-live="assertive">
            {remainingTime}
          </p>
        ) : (
          <p className="kr-big">P{myPosition}</p>
        )}
        {isRacing && (
          <div className="kr-live">
            <p>
              <b>{wpm}</b> WPM
            </p>
            <p>
              <b>{accuracy}%</b> accuracy
            </p>
          </div>
        )}
        <div className="kr-kerb" aria-hidden="true">
          <i style={{ width: `${(myCar?.done ?? 0) * 100}%` }} />
        </div>
        <div className="kr-sheet">
          <label className="kr-typing" ref={panelRef}>
            {isRacing && (
              <textarea
                className="kr-keys"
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
            )}
            <span
              className={`kr-text${passage.mode === "code" ? " is-code" : ""}`}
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
          </label>
          {isRacing && (
            <span className="kr-refocus" aria-hidden="true">
              Click here to keep driving
            </span>
          )}
        </div>
        <p id="rm-passage-text" className="kr-sr">
          {passage.text}
        </p>
      </div>
    </Page>
  );
};

export default PlayerScreen;
