export const calculateAccuracy = (letters, mistakes) => {
  const totalWords = letters + mistakes;

  const accuracy = (letters / totalWords) * 100;

  return Math.floor(accuracy);
};
