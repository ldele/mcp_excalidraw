import React, { useEffect, useRef, useState } from 'react'
import { Sidebar } from '@excalidraw/excalidraw'
// The agent's own reader, run on the scene the server holds (ADR-002: a thin view, no second rules)
import { reviewList } from '../../src/core/review-list'
import type { ReviewFinding, ReviewList, ReviewMark } from '../../src/core/review-list'
import type { ServerElement } from '../../src/types'

// Fork (ADR-002): what the reading makes of the canvas, for the person at it: each mark with the
// component it was matched to, and what the geometry lint found. App renders it inside Excalidraw,
// whose own sidebar it is, and passes the Send button in.

export const REVIEW_PANEL = 'review'
const REFRESH_DELAY_MS = 250

const INTENT_LABEL: Record<ReviewMark['intent'], string> = {
  change: 'Change', remove: 'Remove', question: 'Question', fine: 'Fine'
}

interface Props {
  docked: boolean
  onDock: (docked: boolean) => void
  onOpenChange: (open: boolean) => void
  // Hands App the function to call whenever the server's scene has changed; null on unmount.
  onRefreshReady: (refresh: (() => void) | null) => void
  onShow: (elementIds: string[]) => void
  children?: React.ReactNode
}

export function ReviewPanel({ docked, onDock, onOpenChange, onRefreshReady, onShow, children }: Props): JSX.Element {
  return (
    <Sidebar
      name={REVIEW_PANEL}
      docked={docked}
      onDock={onDock}
      onStateChange={state => onOpenChange(state !== null)}
      className="review-panel"
    >
      {/* Mounted only while the panel is open, so a closed panel reads nothing */}
      <ReviewBody onRefreshReady={onRefreshReady} onShow={onShow} />
      {children && <div className="review-send">{children}</div>}
    </Sidebar>
  )
}

function useReviewList(onRefreshReady: Props['onRefreshReady']): { list: ReviewList | null; failed: boolean } {
  const [list, setList] = useState<ReviewList | null>(null)
  const [failed, setFailed] = useState(false)
  const readyRef = useRef(onRefreshReady)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let latest = 0
    const read = async (): Promise<void> => {
      const request = ++latest
      try {
        const response = await fetch('/api/elements', { signal: AbortSignal.timeout(10000) })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const next = reviewList((await response.json() as { elements: ServerElement[] }).elements)
        if (request !== latest) return
        setList(next)
        setFailed(false)
      } catch (error) {
        if (request !== latest) return
        console.error('The review panel could not read the canvas:', error)
        setFailed(true)
      }
    }
    void read()
    readyRef.current(() => {
      clearTimeout(timer)
      timer = setTimeout(() => void read(), REFRESH_DELAY_MS)
    })
    return () => {
      latest = -1
      clearTimeout(timer)
      readyRef.current(null)
    }
  }, [])
  return { list, failed }
}

function ReviewBody({ onRefreshReady, onShow }: Pick<Props, 'onRefreshReady' | 'onShow'>): JSX.Element {
  const { list, failed } = useReviewList(onRefreshReady)
  return (
    <Sidebar.Tabs>
      <Sidebar.Header>
        <h2 className="review-title">Review</h2>
      </Sidebar.Header>
      <p className="review-summary" role="status">
        {failed ? 'The canvas could not be read. The list may be out of date.'
          : !list ? 'Reading the canvas…'
          : `${list.approved} of ${list.screens} ${list.screens === 1 ? 'screen' : 'screens'} approved`}
      </p>
      <Sidebar.TabTriggers>
        <Sidebar.TabTrigger tab="marks">{`Marks (${list?.marks.length ?? 0})`}</Sidebar.TabTrigger>
        <Sidebar.TabTrigger tab="quality">{`Quality (${list?.findings.length ?? 0})`}</Sidebar.TabTrigger>
      </Sidebar.TabTriggers>
      <Sidebar.Tab tab="marks">
        {list && (list.marks.length > 0
          ? <ul className="review-list">{list.marks.map(mark => <MarkRow key={mark.id} mark={mark} onShow={onShow} />)}</ul>
          : <p className="review-empty">No marks yet. Circle something, draw on it, or write beside it.</p>)}
      </Sidebar.Tab>
      <Sidebar.Tab tab="quality">
        {list && (list.findings.length > 0
          ? <ul className="review-list">{list.findings.map(f => <FindingRow key={f.key} finding={f} onShow={onShow} />)}</ul>
          : <p className="review-empty">Nothing found in this drawing.</p>)}
      </Sidebar.Tab>
    </Sidebar.Tabs>
  )
}

function MarkRow({ mark, onShow }: { mark: ReviewMark; onShow: Props['onShow'] }): JSX.Element {
  return (
    <li>
      <button type="button" className="review-row" title="Show it on the canvas"
        onClick={() => onShow([mark.id, ...(mark.targetId ? [mark.targetId] : [])])}>
        <span className="review-swatch" style={{ backgroundColor: mark.color }} aria-hidden="true" />
        <span className="review-text">
          <strong>{INTENT_LABEL[mark.intent]}{mark.text ? `: ${mark.text}` : ''}</strong>
          <span>{mark.target ? `${mark.relation} ${mark.target}` : 'Not matched to anything'}</span>
          {mark.screen && mark.screen !== mark.target && <small>{mark.screen}</small>}
        </span>
      </button>
    </li>
  )
}

function FindingRow({ finding, onShow }: { finding: ReviewFinding; onShow: Props['onShow'] }): JSX.Element {
  return (
    <li>
      <button type="button" className="review-row" title="Show it on the canvas"
        onClick={() => onShow(finding.elementIds)}>
        <span className="review-text">
          <strong className={`review-${finding.severity}`}>{finding.severity === 'error' ? 'Error' : 'Advice'}</strong>
          <span>{finding.message}</span>
        </span>
      </button>
    </li>
  )
}
