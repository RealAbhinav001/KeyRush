import axios from "axios";
import { errorInterceptor } from "./apiError";
import { getAccessToken } from "./token";
import { refreshToken } from "./auth";
import { store } from "../store";
import { signedOut } from "../features/auth/authSlice";

const AUTH_PATHS = ["/auth/login", "/auth/signup", "/auth/refresh"];

const instance = axios.create({
  baseURL: "/api",
  timeout: 15000,
});

instance.interceptors.response.use(
  (response) => response,

  async (error) => {
    const status = error?.response?.status;
    const original = error.config;
    const url = original?.url;

    if (status === 401 && original && !original._retry && !AUTH_PATHS.includes(url)) {
      original._retry = true;

      try {
        const newToken = await refreshToken();

        original.headers.Authorization = `Bearer ${newToken}`;
      } catch {
        store.dispatch(signedOut());
        return errorInterceptor(error);
      }

      return instance(original);
    }

    return errorInterceptor(error);
  },
);

instance.interceptors.request.use((config) => {
  const accessToken = getAccessToken();

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`;
  }

  return config;
});

export default instance;
