import logger from "../config/logger.js";
import { randomCode } from "../utils/generateRoomCode.js";
import { getRandomPassage } from "../services/getRandomPassage.js";
import { wordPerMinutes } from "../utils/wordPerMinutes.js";
import { calculateAccuracy } from "../utils/calculateAccuracy.js";

const rooms = new Map();
const timers = new Map();
const MAX_PLAYERS = 5;
const EMPTY_ROOM_GRACE_MS = 10000;
const COUNTDOWN_MS = 3000;
const MAX_LETTERS_PER_SECOND = 25;
const MAX_PLAYER_TIME = 30000;

const isInAnyRoom = (id) => {
  for (const value of rooms.values()) {
    const isPlayer = value.players.some((play) => play.id === id);
    if (isPlayer) {
      return true;
    }
  }
  return false;
};

const roomState = (room) => {
  return { players: room.players, hostId: room.hostId };
};

const removePlayer = (roomCode, socket, io) => {
  if (!roomCode) {
    return;
  }

  const room = rooms.get(roomCode);

  if (!room) {
    return;
  }

  const newPlayer = room.players.filter((play) => play.id !== socket.user.id);

  if (socket.user.id === room.hostId) {
    if (newPlayer.length !== 0) {
      room.hostId = newPlayer[0].id;
    }
  }

  room.players = newPlayer;

  if (room.players.length !== 0) {
    io.to(roomCode).emit("room_updated", roomState(room));
  } else {
    const timerId = setTimeout(() => {
      rooms.delete(roomCode);
    }, EMPTY_ROOM_GRACE_MS);

    rooms.set(roomCode, { ...room, timerId: timerId });
  }
};

const handleLeave = (socket, io, isLeaving) => {
  const roomCode = [...socket.rooms].find((id) => id !== socket.id);
  if (!roomCode) {
    return;
  }

  const room = rooms.get(roomCode);
  if (!room) {
    return;
  }

  const socketIds = [...io.sockets.adapter.rooms.get(roomCode)];

  const stillHere = socketIds.some((id) => {
    if (id === socket.id) return false;
    const other = io.sockets.sockets.get(id);

    return other?.user.id === socket.user.id;
  });

  if (stillHere) {
    return;
  }

  if (!isLeaving && room.isStarted) {
    const timerID = setTimeout(() => {
      removePlayer(roomCode, socket, io);
      timers.delete(socket.user.id);
    }, MAX_PLAYER_TIME);
    timers.set(socket.user.id, timerID);

    return;
  }

  removePlayer(roomCode, socket, io);
};

export const registerRoomHandler = (socket, io) => {
  socket.on("create_room", (mode, callback) => {
    if (typeof callback !== "function") {
      return;
    }

    if (mode !== "prose" && mode !== "code") {
      callback({
        status: false,
        error: "INVALID_MODE",
      });
      return;
    }
    logger.info(`Room Creating ${socket.user.id}`);

    if (isInAnyRoom(socket.user.id)) {
      callback({
        status: false,
        error: "ALREADY_IN_ROOM",
      });
      return;
    }

    let code = randomCode();
    while (rooms.has(code)) {
      code = randomCode();
    }

    rooms.set(code, {
      hostId: socket.user.id,
      mode: mode,
      players: [
        {
          id: socket.user.id,
          username: socket.user.username,
          correctCount: 0,
          finishTime: null,
          wpm: null,
          mistakes: 0,
          accuracy: null,
        },
      ],
    });
    socket.join(code);

    const room = rooms.get(code);

    io.to(code).emit("room_updated", roomState(room));

    logger.info(`Room Size is ${rooms.size}`);

    callback({
      status: true,
      code: code,
    });
  });

  socket.on("join_room", (code, callback) => {
    if (typeof callback !== "function") {
      return;
    }
    if (!rooms.has(code)) {
      callback({
        status: false,
        error: "ROOM_NOT_FOUND",
      });
      return;
    }

    const room = rooms.get(code);

    const hasPlayer = room.players.some((user) => user.id === socket.user.id);

    if (!hasPlayer) {
      if (isInAnyRoom(socket.user.id)) {
        callback({
          status: false,
          error: "ALREADY_IN_ROOM",
        });
        return;
      }
    }

    if (room.players.length >= MAX_PLAYERS && !hasPlayer) {
      callback({
        status: false,
        error: "ROOM_FULL",
      });
      return;
    }

    if (room.isStarted === true && !hasPlayer) {
      callback({
        status: false,
        error: "RACE_STARTED",
      });
      return;
    }

    if (!hasPlayer) {
      room.players.push({
        id: socket.user.id,
        username: socket.user.username,
        correctCount: 0,
        finishTime: null,
        wpm: null,
        mistakes: 0,
        accuracy: null,
      });

      clearTimeout(room.timerId);
    }

    const isTimer = timers.get(socket.user.id);

    if (isTimer) {
      clearTimeout(isTimer);
      timers.delete(socket.user.id);
    }

    const player = room.players.find((play) => play.id === socket.user.id);
    socket.join(code);

    io.to(code).emit("room_updated", roomState(room));

    callback({
      status: true,
      message: "Joined",
      passage: room.passage,
      startAt: room.startAt,
      correctCount: player.correctCount,
      mistakes: player.mistakes,
    });
  });

  socket.on("disconnecting", () => {
    handleLeave(socket, io, false);
  });

  socket.on("leave_room", () => {
    const code = [...socket.rooms].find((id) => id !== socket.id);
    handleLeave(socket, io, true);
    socket.leave(code);
  });

  socket.on("start_race", async (callback) => {
    if (typeof callback !== "function") {
      return;
    }

    const roomCode = [...socket.rooms].find((id) => id !== socket.id);

    const room = rooms.get(roomCode);

    if (!room) {
      callback({
        status: false,
        error: "NOT_IN_ROOM",
      });
      return;
    }

    const isHost = socket.user.id === room.hostId;

    if (!isHost) {
      callback({
        status: false,
        error: "NOT_HOST",
      });
      return;
    }

    if (room.isStarted) {
      callback({
        status: false,
        error: "RACE_STARTED",
      });
      return;
    }

    room.isStarted = true;

    try {
      const passage = await getRandomPassage(room.mode);

      const startAt = Date.now() + COUNTDOWN_MS;

      room.passage = passage;
      room.startAt = startAt;

      io.to(roomCode).emit("race_starting", { passage: passage, startAt: startAt });
    } catch (error) {
      room.isStarted = false;
      logger.error(error);
      callback({
        status: false,
        error: "INTERNAL_ERROR",
      });
      return;
    }

    callback({
      status: true,
      message: "Yes",
    });
  });

  socket.on("current_time", (callback) => {
    if (typeof callback !== "function") {
      return;
    }
    const time = Date.now();

    callback({
      status: true,
      currentTime: time,
    });
  });

  socket.on("race_progress", (correctCount, mistakes) => {
    const roomCode = [...socket.rooms].find((id) => id !== socket.id);
    if (!roomCode) {
      return;
    }

    const room = rooms.get(roomCode);
    if (!room) {
      return;
    }

    const player = room.players.find((play) => play.id === socket.user.id);
    if (!player) {
      return;
    }

    if (player.finishTime) {
      return;
    }

    if (!room.startAt) {
      return;
    }

    if (!Number.isInteger(correctCount)) {
      return;
    }

    if (!Number.isInteger(mistakes)) {
      return;
    }

    const roomPassage = room.passage.text;

    if (correctCount > roomPassage.length) {
      return;
    }

    if (correctCount < 0 || mistakes < 0) {
      return;
    }

    const secondsPassed = (Date.now() - room.startAt) / 1000;
    const maxAllowed = secondsPassed * MAX_LETTERS_PER_SECOND;

    if (correctCount > maxAllowed) {
      return;
    }

    player.correctCount = correctCount;
    player.mistakes = mistakes;

    if (correctCount === roomPassage.length) {
      player.finishTime = Date.now() - room.startAt;
      const wpm = wordPerMinutes(roomPassage.length, player.finishTime);
      player.wpm = wpm;
      player.accuracy = calculateAccuracy(correctCount, mistakes);
    }

    io.to(roomCode).emit("room_updated", roomState(room));
  });

  socket.on("race_again", (callback) => {
    if (typeof callback !== "function") {
      return;
    }

    const roomCode = [...socket.rooms].find((id) => id !== socket.id);

    const room = rooms.get(roomCode);
    if (!room) {
      callback({
        status: false,
        error: "NOT_IN_ROOM",
      });
      return;
    }

    if (room.hostId !== socket.user.id) {
      callback({
        status: false,
        error: "NOT_HOST",
      });
      return;
    }

    const everyoneFinished = room.players.every((play) => play.finishTime !== null);
    if (!everyoneFinished) {
      callback({
        status: false,
        error: "RACE_NOT_FINISHED",
      });
      return;
    }

    room.isStarted = false;
    room.passage = null;
    room.startAt = null;

    for (const player of room.players) {
      player.correctCount = 0;
      player.mistakes = 0;
      player.finishTime = null;
      player.wpm = null;
      player.accuracy = null;
    }

    io.to(roomCode).emit("room_updated", roomState(room));
    io.to(roomCode).emit("race_reset");

    callback({
      status: true,
    });
  });
};
