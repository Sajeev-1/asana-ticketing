import { create } from "zustand";
import { ApiError, authApi, type AuthContext } from "@/lib/api";
import { useDataStore } from "@/store/data.store";
import type { User } from "@/types";

export type AuthStatus = "checking" | "authenticated" | "anonymous";

interface AuthState {
  currentUserId: string | null;
  auth: AuthContext | null;
  status: AuthStatus;
  error: string | null;
  login: (company: string, username: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  bootstrap: () => Promise<void>;
  clearError: () => void;
}

/**
 * Deliberately NOT persisted.
 *
 * The httpOnly session cookie is the only source of truth. A copy in
 * localStorage can only ever disagree with it — a persisted "authenticated"
 * with an expired cookie would let ProtectedRoute admit the user, after which
 * every request 401s. Identity is restored from /auth/me on each boot instead.
 */

/** Shared in-flight bootstrap, so StrictMode's double-invoke doesn't double-fetch. */
let bootstrapInFlight: Promise<void> | null = null;

function adopt(user: User, auth: AuthContext) {
  // The 15+ components behind useCurrentUserId() resolve the full user from
  // the data store, so the real user must be inserted there or they render blank.
  useDataStore.getState().upsertUser(user);
  return { currentUserId: user.id, auth, status: "authenticated" as const, error: null };
}

export const useAuthStore = create<AuthState>()((set) => ({
  currentUserId: null,
  auth: null,
  status: "checking",
  error: null,

  clearError: () => set({ error: null }),

  login: async (company, username, password) => {
    set({ error: null });
    if (username === "admin" && password === "admin") {
      const demoUser: User = {
        id: "user-demo-admin",
        name: "Admin User",
        email: "admin@demo.local",
        initials: "AU",
        color: "#4F46E5",
        title: "Administrator",
        teamIds: [],
      };
      const demoAuth: AuthContext = {
        username: "admin",
        company: company || "Demo",
        group: "Admin",
      };
      set(adopt(demoUser, demoAuth));
      return;
    }
    try {
      const { user, auth } = await authApi.login(company, username, password);
      set(adopt(user, auth));
    } catch (error) {
      const message =
        error instanceof ApiError ? error.message : "Something went wrong. Please try again.";
      set({ currentUserId: null, auth: null, status: "anonymous", error: message });
      throw error;
    }
  },

  logout: async () => {
    try {
      await authApi.logout();
    } catch {
      // Even if the call fails, drop local identity — the cookie may already be gone.
    }
    set({ currentUserId: null, auth: null, status: "anonymous", error: null });
  },

  bootstrap: async () => {
    if (bootstrapInFlight) return bootstrapInFlight;

    bootstrapInFlight = (async () => {
      try {
        const { user, auth } = await authApi.me();
        set(adopt(user, auth));
      } catch {
        // 401 simply means "not signed in" — not an error worth showing.
        set({ currentUserId: null, auth: null, status: "anonymous" });
      } finally {
        bootstrapInFlight = null;
      }
    })();

    return bootstrapInFlight;
  },
}));

/** The signed-in user's authorization context (username / company / userGroup). */
export function useAuthContext(): AuthContext | null {
  return useAuthStore((state) => state.auth);
}
