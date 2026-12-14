const prose = [
  "The lights go out and twenty engines answer at once. For the first few seconds nobody is thinking about the finish. You watch the gap ahead, you feel the car settle, and you wait for the one small mistake that lets you through.",
  "Rain changes everything on a race track. The fast line turns slippery, the braking points move, and the driver who was quickest an hour ago is suddenly careful. Good teams plan for dry weather, but great teams are ready for the clouds.",
  "Typing fast is mostly about staying calm. Your hands already know where the letters are, so the trick is to stop checking. Look a few words ahead, keep a steady rhythm, and let a small mistake go instead of chasing it.",
  "A good engineer leaves a trail. Clear names, short functions, and an honest note about why something strange is there. The computer does not need any of it, but the tired person who opens the file next winter will be grateful.",
  "Every bug has a moment when it makes perfect sense. Before that, the program seems haunted. Then you read one line slowly, the one you were sure about, and the whole mystery folds up into a missing word or a wrong sign.",
  "The night train leaves the city at ten and crosses the plains in the dark. By morning there are hills outside the window and tea in paper cups. Nobody is in a hurry, because the only job left is to arrive.",
  "Nobody builds a bridge by guessing. You measure the river, study the ground, and test the steel long before the first truck rolls over it. Software is younger than bridges, but the people who depend on it deserve the same care.",
  "Practice looks boring from the outside. The same corner, the same scale, the same ten lines written again. But each time something tiny gets smoother, and one day the hard part is simply a thing that you know how to do.",
  "On a clear night far from town the sky looks crowded. The light from some of those stars started its trip before there were cities to leave. It crossed all that empty space, and it ended in the eyes of someone out for a walk.",
  "The kitchen was quiet except for the kettle. She wrote the plan on the back of an envelope, crossed out half of it, and smiled. What was left was small enough to finish by Sunday and good enough to be proud of.",
];

const code = [
  `const debounce = (fn, delay) => {
  let timer;

  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      fn(...args);
    }, delay);
  };
};`,
  `const groupBy = (items, key) => {
  const groups = {};

  for (const item of items) {
    const name = item[key];
    groups[name] = groups[name] || [];
    groups[name].push(item);
  }

  return groups;
};`,
  `const wordsPerMinute = (characters, seconds) => {
  if (seconds === 0) {
    return 0;
  }

  const words = characters / 5;
  const minutes = seconds / 60;

  return Math.round(words / minutes);
};`,
  `const loadUser = async (id) => {
  const response = await fetch("/api/users/" + id);

  if (!response.ok) {
    throw new Error("Could not load the user");
  }

  const data = await response.json();
  return data.user;
};`,
  `const binarySearch = (list, target) => {
  let low = 0;
  let high = list.length - 1;

  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    if (list[mid] === target) return mid;
    if (list[mid] < target) low = mid + 1;
    else high = mid - 1;
  }

  return -1;
};`,
  `class Stack {
  constructor() {
    this.items = [];
  }

  push(item) {
    this.items.push(item);
  }

  pop() {
    return this.items.pop();
  }

  get size() {
    return this.items.length;
  }
}`,
  `const retry = async (task, attempts) => {
  for (let i = 1; i <= attempts; i++) {
    try {
      return await task();
    } catch (error) {
      if (i === attempts) throw error;
    }
  }
};`,
  `const Counter = () => {
  const [count, setCount] = useState(0);

  const increase = () => {
    setCount((current) => current + 1);
  };

  return <button onClick={increase}>Laps: {count}</button>;
};`,
  `const requireRole = (role) => (req, res, next) => {
  if (req.user.role !== role) {
    return res.status(403).json({
      error: { code: "FORBIDDEN" },
    });
  }

  next();
};`,
  `const shuffle = (list) => {
  const copy = [...list];

  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }

  return copy;
};`,
];

export const passages = [
  ...prose.map((text) => ({ text, mode: "prose" })),
  ...code.map((text) => ({ text, mode: "code" })),
];
