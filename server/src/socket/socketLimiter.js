import logger from "../config/logger.js";

const limits = new Map();
const MESSAGE_LIMIT = 20;
const TIME_LIMIT = 1000;
const CLEAN_MS = 60000;

setInterval(() => {
  for (const [id, player] of limits) {
    const timeTaken = Date.now() - player.time;
    if (timeTaken > TIME_LIMIT) {
      limits.delete(id);
    }
  }
}, CLEAN_MS);

export const socketLimiter = (socket) => {
  socket.use(([, ...arg], next) => {
    const player = limits.get(socket.user.id);
    const callback = arg[arg.length - 1];

    if (!player) {
      limits.set(socket.user.id, { message: 1, time: Date.now(), logged: false });
    } else {
      const isTime = Date.now() - player.time;

      if (isTime > TIME_LIMIT) {
        player.message = 0;
        player.time = Date.now();
        player.logged = false;
      }

      if (player.message >= MESSAGE_LIMIT && isTime < TIME_LIMIT) {
        if (!player.logged) {
          logger.warn(`Too many socket messages from ${socket.user.id}`);
          player.logged = true;
        }

        if (typeof callback === "function") {
          callback({
            status: false,
            error: "RATE_LIMITED",
          });
        }
        return;
      } else {
        player.message += 1;
      }
    }
    next();
  });
};
