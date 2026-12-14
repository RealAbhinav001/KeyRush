import connectDB from "../config/db.js";
import { disconnectDB } from "../config/db.js";
import Passage from "../models/passageModel.js";
import logger from "../config/logger.js";
import { passages } from "../data/passages.js";

const seed = async () => {
  try {
    let added = 0;
    let skipped = 0;
    await connectDB();

    for (const passage of passages) {
      const exists = await Passage.exists({ text: passage.text });
      if (!exists) {
        await Passage.create({
          text: passage.text,
          mode: passage.mode,
        });

        added += 1;
      } else {
        skipped += 1;
      }
    }

    logger.info(`Added ${added} and Skipped is ${skipped}`);

    await disconnectDB();
  } catch (error) {
    logger.fatal(error, "Seeding Fail");
    process.exit(1);
  }
};

seed();
