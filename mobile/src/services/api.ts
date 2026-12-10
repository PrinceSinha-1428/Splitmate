import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL;

if (!API_BASE_URL) {
  throw new Error("EXPO_PUBLIC_API_URL is not configured");
}

async function getAuthToken(): Promise<string | null> {
  if (Platform.OS === "web") {
    return localStorage.getItem("auth_token");
  }

  return AsyncStorage.getItem("auth_token");
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// Attach the token automatically to protected API requests.
api.interceptors.request.use(async (config) => {
  const token = await getAuthToken();

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});


let onUnauthorized: (() => void) | null = null;

export const setUnauthorizedHandler = (handler: () => void) => {
  onUnauthorized = handler;
};

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      if (error.response.status === 401) {
        onUnauthorized?.();

        return Promise.reject(new Error("Please login again."));
      }

      // Never show raw server failures or status codes to the user.
      const message =
        error.response.status >= 500
          ? "Something went wrong on our side. Please try again in a moment."
          : error.response.data?.message ||
            "We couldn't complete that. Please try again.";

      return Promise.reject(new Error(message));
    }

    if (error.code === "ECONNABORTED") {
      return Promise.reject(new Error("This is taking longer than usual. Please try again."));
    }

    return Promise.reject(
      new Error(
        "Can't reach the server. Check your internet connection and try again."
      )
    );
  }
);