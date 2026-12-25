import { Server } from "socket.io";
import { unauthenticatedError } from "../utils/errors.js";
import { verifyAccessToken } from "../utils/token.js";
import { findAuthUser } from "../services/findAuthUser.js";
import { registerRoomHandler } from "./roomHandler.js";
import { socketLimiter } from "./socketLimiter.js";
import logger from "../config/logger.js";

export const setUpSocket = (httpServer) => {
  const io = new Server(httpServer);

  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;

    try {
      if (!token) {
        const err = unauthenticatedError();
        throw err;
      }
      const payload = verifyAccessToken(token);
      socket.user = await findAuthUser(payload.userId);
      next();
    } catch (error) {
      if (error.code === "UNAUTHENTICATED") {
        error.data = error.code;
        next(error);
      } else {
        logger.error(error);
        const newError = new Error("Something went wrong. Please try again later.");
        newError.data = "INTERNAL_ERROR";

        next(newError);
      }
    }
  });

  io.on("connection", (socket) => {
    socketLimiter(socket);
    registerRoomHandler(socket, io);
  });

  return io;
};
