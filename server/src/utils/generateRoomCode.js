import crypto from "node:crypto";

export const randomCode = () => {
  const code = crypto.randomInt(10000, 100000);

  return code.toString();
};
