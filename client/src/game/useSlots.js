import { useState } from "react";

// Gives every player one of the five cars, and keeps it while they stay in the room.
// You always drive car 0 on your own screen.
const assign = (old, players, userId) => {
  const slots = {};
  for (const { id } of players) {
    if (id === userId) slots[id] = 0;
    else if (old[id] !== undefined) slots[id] = old[id];
  }
  for (const { id } of players) {
    if (slots[id] !== undefined) continue;
    const taken = Object.values(slots);
    slots[id] = [1, 2, 3, 4].find((slot) => !taken.includes(slot)) ?? 4;
  }
  return slots;
};

export const useSlots = (players, userId) => {
  const [known, setKnown] = useState({ players: null, slots: {} });
  if (known.players === players) return known.slots;
  const slots = assign(known.slots, players, userId);
  setKnown({ players, slots });
  return slots;
};
