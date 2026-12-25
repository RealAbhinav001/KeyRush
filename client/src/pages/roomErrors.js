// Words shown to the player for each error code the room server sends.
// Content only: the pages still decide when an error happens.
const ERROR_TEXT = {
  ROOM_NOT_FOUND: "No room has that code. Check the digits with whoever sent it.",
  RATE_LIMITED: "Too many messages at once. Wait a moment, then try again.",
  ROOM_FULL: "That room is full. A room holds 5 racers.",
  ALREADY_IN_ROOM: "You're already in a room. Leave it before you start or join another.",
  INVALID_MODE: "Pick Prose or Code, then try again.",
  NOT_HOST: "Only the host can start a race.",
  RACE_NOT_FINISHED: "Someone is still racing. Wait until everyone has finished.",
  RACE_STARTED: "This race has already started.",
  NOT_IN_ROOM: "You're not in this room any more. Go home and join again.",
  INTERNAL_ERROR: "The server couldn't start the race. Try again in a moment.",
};

export const errorText = (code) => ERROR_TEXT[code] ?? code ?? "Something went wrong. Try again.";
