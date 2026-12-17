import { Component, type ReactNode } from 'react'

/**
 * Catches a crash in any page so one bad render can't turn the whole app into a blank window.
 * Shows a calm "something went wrong" card with Reload; the error is also written to the console,
 * which the desktop app saves to its error log.
 */
export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, { error: Error | null }> {
  state = { error: null as Error | null }
  static getDerivedStateFromError(error: Error) { return { error } }
  componentDidCatch(error: Error, info: { componentStack?: string | null }) { console.error('EON page crashed:', error, info.componentStack) }
  // moving to another page clears the error, so the rest of the app stays usable
  componentDidUpdate(prev: { resetKey?: string }) { if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null }) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="page" style={{ display: 'grid', placeItems: 'center', minHeight: '60vh' }}>
        <div className="card" role="alert" style={{ maxWidth: 440, padding: 28, textAlign: 'center' }}>
          <h2 style={{ marginTop: 0 }}>Something went wrong on this page</h2>
          <p className="muted">Your orders are safe. Reload to carry on — if it keeps happening, tell EON support what you clicked.</p>
          <div className="row" style={{ justifyContent: 'center', gap: 8 }}>
            <button className="btn btn-ghost" onClick={() => this.setState({ error: null })}>Try again</button>
            <button className="btn btn-primary" onClick={() => location.reload()}>Reload app</button>
          </div>
        </div>
      </div>
    )
  }
}
