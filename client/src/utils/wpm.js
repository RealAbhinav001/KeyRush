const LETTER_PER_WORD = 5;
const ONE_MINUTES = 60 * 1000;

export const wordPerMinutes = (letters, finishTime) => {
  if (letters === 0 || finishTime === 0) {
    return 0;
  }

  const timeLeft = ONE_MINUTES / finishTime;
  const totalWords = letters / LETTER_PER_WORD;

  const wpm = totalWords * timeLeft;

  return Math.round(wpm);
};
