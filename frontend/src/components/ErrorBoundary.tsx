import React from 'react';

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode }, { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <main>
          <section className="card">
            <h3>Something went wrong in this view</h3>
            <p>{this.state.error.message}</p>
            <button onClick={() => this.setState({ error: null })}>Try again</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
