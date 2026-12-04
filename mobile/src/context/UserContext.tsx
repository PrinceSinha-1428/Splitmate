import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode, Dispatch, SetStateAction } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Platform } from "react-native";
import { api, setUnauthorizedHandler } from "@/services/api";

export type Expense = {
  id: string;
  description: string;
  amount: number;
  paidById: string;
  participantIds: string[];
  splitAmount: number;
  createdAt: string;
};

export type Friend = {
  id: string;
  name: string;
  email?: string;
  amount: number;
  type: "owesYou" | "youOwe" | "settled";
};

export type Settlement = {
  id: string;
  friendId: string;
  amount: number;
  createdAt: string;
};

export type User = {
  id: string;
  name: string;
  email?: string;
  dueAmount: number;
  ownedAmount: number;
  friends: Friend[];
  expenses: Expense[];
  settlements: Settlement[];
};

type AuthResponse = {
  message?: string;
  user: {
    id: string;
    name: string;
    email: string;
  };
  token: string;
};

type UserContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;
  setUser: Dispatch<SetStateAction<User | null>>;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    password: string
  ) => Promise<void>;
  logout: () => Promise<void>;
};

const TOKEN_KEY = "auth_token";
const USER_KEY = "auth_user";

const UserContext = createContext<UserContextType | undefined>(undefined);

async function getStoredValue(key: string): Promise<string | null> {
  if (Platform.OS === "web") {
    return localStorage.getItem(key);
  }

  return AsyncStorage.getItem(key);
}

async function saveStoredValue(
  key: string,
  value: string
): Promise<void> {
  if (Platform.OS === "web") {
    localStorage.setItem(key, value);
    return;
  }

  await AsyncStorage.setItem(key, value);
}

async function removeStoredValue(key: string): Promise<void> {
  if (Platform.OS === "web") {
    localStorage.removeItem(key);
    return;
  }

  await AsyncStorage.removeItem(key);
}

function createUser(authUser: AuthResponse["user"]): User {
  return {
    id: authUser.id,
    name: authUser.name,
    email: authUser.email,
    dueAmount: 0,
    ownedAmount: 0,
    friends: [],
    expenses: [],
    settlements: [],
  };
}

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadSession() {
      try {
        const [storedToken, storedUser] = await Promise.all([
          getStoredValue(TOKEN_KEY),
          getStoredValue(USER_KEY),
        ]);

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser) as User);
        }
      } catch (error) {
        console.error("Could not load session:", error);
      } finally {
        setLoading(false);
      }
    }

    loadSession();
  }, []);


  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
    });
  
    return () => {
      setUnauthorizedHandler(() => {});
    };
  }, []);

  async function saveSession(response: AuthResponse) {
    const authenticatedUser = createUser(response.user);

    await Promise.all([
      saveStoredValue(TOKEN_KEY, response.token),
      saveStoredValue(USER_KEY, JSON.stringify(authenticatedUser)),
    ]);

    setToken(response.token);
    setUser(authenticatedUser);
  }

  async function login(email: string, password: string) {
    const response = await api.post<AuthResponse>("/auth/login", {
      email,
      password,
    });

    await saveSession(response.data);
  }

  async function register(
    name: string,
    email: string,
    password: string
  ) {
    const response = await api.post<AuthResponse>("/auth/register", {
      name,
      email,
      password,
    });

    await saveSession(response.data);
  }

  async function logout() {
    await Promise.all([
      removeStoredValue(TOKEN_KEY),
      removeStoredValue(USER_KEY),
    ]);

    setToken(null);
    setUser(null);
  }

  return (
    <UserContext.Provider
      value={{
        user,
        token,
        loading,
        setUser,
        login,
        register,
        logout,
      }}
    >
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);

  if (!context) {
    throw new Error("useUser must be used inside UserProvider");
  }

  return context;
}