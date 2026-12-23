import React from 'react'

// Fork (ADR-007 option 3, SPEC-009): sends the round of markup, by ticking the legend's Send box
// for the person. App shows it, beside upstream's CanvasToolbar, only on a scene with that box.

export type SendStatus = 'idle' | 'sending' | 'sent' | 'error'

interface Props {
  status: SendStatus
  disabled: boolean
  onSend: () => void
}

export function SendButton({ status, disabled, onSend }: Props): JSX.Element {
  return (
    <div className="send-round">
      <span role="status">
        {status === 'sent' && <span className="sent">Sent</span>}
        {status === 'error' && <span className="not-sent">Not sent</span>}
      </span>
      <button
        type="button"
        className="btn-send"
        onClick={onSend}
        disabled={disabled || status === 'sending'}
        title="Tick the Send box: Claude reads your marks once you send them"
      >
        {status === 'sending' ? 'Sending…' : 'Send to Claude'}
      </button>
    </div>
  )
}
