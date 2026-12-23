import { Component, type ReactNode } from "react";

// This boundary sits outside the router and query providers.
export class ErrorBoundary extends Component<{ children?: ReactNode }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="min-h-screen bg-background text-foreground grid place-items-center p-6">
        <div role="alert" className="max-w-lg space-y-5">
          <strong>Notes CSBS / Application error</strong>
          <h1 className="text-3xl font-bold">This page stopped working</h1>
          <p>Reload to try again. If the problem continues, tell us which page you were opening.</p>
          <div className="flex flex-wrap items-center gap-6">
            <button className="rounded-lg bg-primary text-primary-foreground px-5 py-3" onClick={() => window.location.reload()}>Reload page</button>
            <a className="underline" href="/">Home</a>
            <a className="underline" href="mailto:notescsbsbmsce@gmail.com?subject=Page%20error">Report an issue</a>
          </div>
        </div>
      </main>
    );
  }
}
