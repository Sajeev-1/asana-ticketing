import { useAuthStore } from "@/store/auth.store";

export function useCurrentUserId(): string {
  // Every authenticated screen sits behind ProtectedRoute, so this is always set
  // by the time a component reads it.
  //
  // Falls back to "" rather than a real seed id: "u1" would silently render a
  // mock user's data if anything ever regressed. "" resolves to undefined in
  // every users.find(...), which Avatar already handles with a placeholder.
  return useAuthStore((state) => state.currentUserId) ?? "";
}
