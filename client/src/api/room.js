import { socket } from "./socket";

export const createRoom = (mode) => {
  return socket.emitWithAck("create_room", mode);
};

export const joinRoom = (code) => {
  return socket.emitWithAck("join_room", code);
};

export const getClockOffset = async () => {
  const sentAt = Date.now();
  const answer = await socket.emitWithAck("current_time");
  const receivedAt = Date.now();

  const offset = answer.currentTime + (receivedAt - sentAt) / 2 - receivedAt;

  return offset;
};

export const startRace = () => {
  return socket.emitWithAck("start_race");
};

export const sendProgress = (correctCount, mistakes) => {
  if (!socket.connected) {
    return;
  }
  socket.emit("race_progress", correctCount, mistakes);
};

export const raceAgain = () => {
  return socket.emitWithAck("race_again");
};
