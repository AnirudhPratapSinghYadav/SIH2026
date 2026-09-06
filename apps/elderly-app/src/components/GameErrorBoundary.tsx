import { Component, type ErrorInfo, type ReactNode } from "react";
import { Link } from "react-router-dom";

import { useI18n } from "../context/LanguageContext";
import { LargeButton } from "./LargeButton";

type Props = { children: ReactNode };
type State = { failed: boolean };

function GameRecovery() {
  const { tx } = useI18n();
  return (
    <main className="min-w-0">
      <p className="text-body text-warm-charcoal [overflow-wrap:anywhere]">{tx("tryAgainGentle")}</p>
      <div className="mt-5">
        <Link to="/games" className="block">
          <LargeButton>{tx("chooseActivity")}</LargeButton>
        </Link>
      </div>
    </main>
  );
}

/**
 * Games must never leave a blank white page if a hook throws after adaptive
 * load. Show a single recovery path back to the game list.
 */
export class GameErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Game screen failed", error, info.componentStack);
  }

  render() {
    if (!this.state.failed) {
      return this.props.children;
    }
    return <GameRecovery />;
  }
}
