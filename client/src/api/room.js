import { socket } from "./socket";

export const createRoom = (mode) => {
  return socket.emitWithAck("create_room", mode);
};

export const joinRoom = (code) => {
  return socket.emitWithAck("join_room", code);
};
