import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { useAuthStore } from "./store/auth.store";
import "./index.css";

// Restore the session before the first render. The store starts in "checking",
// so ProtectedRoute always has a definite state to gate on and never needs a
// pre-bootstrap special case.
void useAuthStore.getState().bootstrap();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
