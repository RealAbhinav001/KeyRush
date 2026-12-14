import logger from "../config/logger.js";
import { randomCode } from "../utils/generateRoomCode.js";

const rooms = new Map();

export const registerRoomHandler = (socket) => {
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

    let code = randomCode();
    while (rooms.has(code)) {
      code = randomCode();
    }

    rooms.set(code, { hostId: socket.user.id, mode: mode });
    socket.join(code);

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
      return
    }
    socket.join(code);

    callback({
      status: true,
      message: "Joined",
    });
  });
};
