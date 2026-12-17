// Words shown to the player for each error code the room server sends.
// Content only: the pages still decide when an error happens.
const ERROR_TEXT = {
  ROOM_NOT_FOUND: "No room has that code. Check the digits with whoever sent it.",
  ROOM_FULL: "That grid is full. A room holds 5 racers.",
  ALREADY_IN_ROOM: "You're already in a room. Leave it before you start or join another.",
  INVALID_MODE: "Pick Prose or Code, then try again.",
};

export const errorText = (code) => ERROR_TEXT[code] ?? code ?? "Something went wrong. Try again.";
