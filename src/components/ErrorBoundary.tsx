import { Component, type ReactNode } from "react";
import { Logo } from "./Logo";

/** Replaces a crashed screen with a way back instead of a blank page. */
export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="center" role="alert">
        <Logo />
        <h1>Something went wrong</h1>
        <p>Reload the page to continue. Saved answers are not affected.</p>
        <button
          className="button button--primary primary"
          onClick={() => location.reload()}
        >
          Reload
        </button>
      </div>
    );
  }
}
