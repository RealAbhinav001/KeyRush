import { socket } from "./socket";

export const createRoom = (mode) => {
  return socket.emitWithAck("create_room", mode);
};
