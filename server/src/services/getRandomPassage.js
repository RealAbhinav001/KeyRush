import Passage from "../models/passageModel.js";

export const getRandomPassage = async (mode) => {
  const result = await Passage.aggregate([{ $match: { mode: mode } }, { $sample: { size: 1 } }]);

  if (result.length === 0) {
    const error = new Error(`No passages found for mode: ${mode}`);
    throw error;
  }

  return { text: result[0].text, mode: mode, _id: result[0]._id };
};
