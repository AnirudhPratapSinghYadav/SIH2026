import { Navigate } from "react-router-dom";

import { isSplashComplete } from "../lib/splashGate";
import { Home } from "./Home";

export function RootGate() {
  if (!isSplashComplete()) {
    return <Navigate to="/splash" replace />;
  }
  return <Home />;
}
