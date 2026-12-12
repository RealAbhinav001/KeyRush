import { io } from "socket.io-client";
import { getAccessToken } from "./token";
import { refreshToken } from "./auth";
import { store } from "../store";
import { signedOut } from "../features/auth/authSlice";

let hasTriedRefresh = false;

export const socket = io({
  autoConnect: false,
  auth: (cb) => {
    cb({ token: getAccessToken() });
  },
});

socket.on("connect_error", async (error) => {
  if (hasTriedRefresh === true) {
    return;
  }

  if (error.data === "UNAUTHENTICATED") {
    try {
      hasTriedRefresh = true;
      await refreshToken();
      socket.connect();
    } catch {
      store.dispatch(signedOut());
    }
  }
});

socket.on("connect", () => {
  hasTriedRefresh = false;
});
