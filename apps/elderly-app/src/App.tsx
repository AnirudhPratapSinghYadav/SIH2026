import { Navigate, Route, Routes } from "react-router-dom";

import { GameErrorBoundary } from "./components/GameErrorBoundary";
import { AppFrame } from "./layout/AppFrame";
import { ArithmeticGame } from "./games/Arithmetic/ArithmeticGame";
import { AttentionGame } from "./games/AttentionReaction/AttentionGame";
import { FaceRecallGame } from "./games/FaceRecall/FaceRecallGame";
import { MemoryMatch } from "./games/MemoryMatch/MemoryMatch";
import { NamingGame } from "./games/PictureNaming/NamingGame";
import { PathMazeGame } from "./games/PathMaze/PathMazeGame";
import { SequencingGame } from "./games/Sequencing/SequencingGame";
import { GameResult } from "./screens/GameResult";
import { GameSelect } from "./screens/GameSelect";
import { Login } from "./screens/Login";
import { MemoryCultural, MemoryPersonal, Reminiscence } from "./screens/Reminiscence";
import { Reminders } from "./screens/Reminders";
import { RootGate } from "./screens/RootGate";
import { Settings } from "./screens/Settings";
import { Splash } from "./screens/Splash";

export function App() {
  return (
    <AppFrame>
      <Routes>
        <Route path="/splash" element={<Splash />} />
        <Route path="/login" element={<Login />} />
        <Route path="/" element={<RootGate />} />
        <Route path="/games" element={<GameSelect />} />
        <Route path="/games/memory-match" element={<GameErrorBoundary><MemoryMatch /></GameErrorBoundary>} />
        <Route path="/games/attention-reaction" element={<GameErrorBoundary><AttentionGame /></GameErrorBoundary>} />
        <Route path="/games/sequencing" element={<GameErrorBoundary><SequencingGame /></GameErrorBoundary>} />
        <Route path="/games/picture-naming" element={<GameErrorBoundary><NamingGame /></GameErrorBoundary>} />
        <Route path="/games/arithmetic" element={<GameErrorBoundary><ArithmeticGame /></GameErrorBoundary>} />
        <Route path="/games/path-maze" element={<GameErrorBoundary><PathMazeGame /></GameErrorBoundary>} />
        <Route path="/games/face-recall" element={<GameErrorBoundary><FaceRecallGame /></GameErrorBoundary>} />
        <Route path="/games/memory-match/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/games/attention-reaction/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/games/sequencing/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/games/picture-naming/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/games/arithmetic/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/games/path-maze/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/games/face-recall/result" element={<GameErrorBoundary><GameResult /></GameErrorBoundary>} />
        <Route path="/reminders" element={<Reminders />} />
        <Route path="/memories" element={<Reminiscence />} />
        <Route path="/memories/personal" element={<MemoryPersonal />} />
        <Route path="/memories/cultural" element={<MemoryCultural />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="*" element={<Navigate to="/splash" replace />} />
      </Routes>
    </AppFrame>
  );
}
