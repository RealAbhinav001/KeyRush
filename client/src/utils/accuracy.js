export const calculateAccuracy = (letters, mistakes) => {
  if (letters === 0 && mistakes === 0) {
    return 100;
  }
  const totalWords = letters + mistakes;

  const accuracy = (letters / totalWords) * 100;

  return Math.floor(accuracy);
};
