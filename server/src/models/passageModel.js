import mongoose from "mongoose";

const passageSchema = new mongoose.Schema(
  {
    text: {
      type: String,
      required: true,
      minLength: 150,
      maxLength: 400,
    },
    mode: {
      type: String,
      required: true,
      enum: ["prose", "code"],
    },
  },
  {
    timestamps: true,
  },
);

const Passage = mongoose.model("Passage", passageSchema);

export default Passage;
