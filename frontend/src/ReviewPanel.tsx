import React, { useEffect, useRef, useState } from 'react'
import { Sidebar, hashElementsVersion } from '@excalidraw/excalidraw'
// The agent's own reader, run on the scene in the tab (ADR-002: a thin view, no second rules)
import { reviewList, sceneInTab } from '../../src/core/review-list'
import type { ReviewFinding, ReviewList, ReviewMark, ReviewScreen } from '../../src/core/review-list'
import type { ServerElement } from '../../src/types'
import type { ExcalidrawElement } from '@excalidraw/excalidraw/element/types'
import { ResizeHandle } from './ResizeHandle'

// Fork (ADR-002): what the reading makes of the canvas, for the person at it: each screen with its
// approval, each mark with the component it was matched to, and what the geometry lint found. App
// renders it inside Excalidraw, whose own sidebar it is, and passes the Send button in.

export const REVIEW_PANEL = 'review'
// Long enough to join one gesture's changes, too short to notice.
const READ_DELAY_MS = 60

const INTENT_LABEL: Record<ReviewMark['intent'], string> = {
  change: 'Change', remove: 'Remove', question: 'Question', fine: 'Fine'
}

export interface ReviewRefresh {
  // The tab's drawing may have changed: read it again if it did. Cheap enough for every onChange.
  tabChanged: () => void
  // The server's did: fetch its copy, which says who drew what, then read.
  serverChanged: () => void
}

interface BodyProps {
  readTab: () => readonly ExcalidrawElement[]
  // Hands App the functions to call when a scene has changed; null on unmount.
  onRefreshReady: (refresh: ReviewRefresh | null) => void
  onShow: (elementIds: string[]) => void
  onApprove: (screen: ReviewScreen) => void
  onDelete: (elementId: string) => void
}

interface Props extends BodyProps {
  docked: boolean
  onDock: (docked: boolean) => void
  onOpenChange: (open: boolean) => void
  onResize: (width: number) => void
  children?: React.ReactNode
}

export function ReviewPanel({ docked, onDock, onOpenChange, onResize, children, ...body }: Props): JSX.Element {
  return (
    <Sidebar
      name={REVIEW_PANEL}
      docked={docked}
      onDock={onDock}
      onStateChange={state => onOpenChange(state !== null)}
      className="review-panel"
    >
      <ResizeHandle onResize={onResize} />
      {/* Mounted only while the panel is open, so a closed panel reads nothing */}
      <ReviewBody {...body} />
      {children && <div className="review-send">{children}</div>}
    </Sidebar>
  )
}

function useReviewList(
  readTab: BodyProps['readTab'],
  onRefreshReady: BodyProps['onRefreshReady']
): { list: ReviewList | null; failed: boolean } {
  const [list, setList] = useState<ReviewList | null>(null)
  const [failed, setFailed] = useState(false)
  const readTabRef = useRef(readTab)
  readTabRef.current = readTab
  const readyRef = useRef(onRefreshReady)
  useEffect(() => {
    let server: ServerElement[] | null = null
    let shownHash: number | null = null
    let readTimer: ReturnType<typeof setTimeout> | undefined
    // Set from the server's change until its copy is here: until then an agent's new element
    // would read as the person's.
    let fetching: ReturnType<typeof setTimeout> | true | undefined
    let latest = 0
    const read = (): void => {
      if (!server) return
      const tab = readTabRef.current()
      shownHash = hashElementsVersion(tab)
      setList(reviewList(sceneInTab(tab as unknown as ServerElement[], server)))
    }
    const fetchServer = async (): Promise<void> => {
      const request = ++latest
      fetching = true
      try {
        const response = await fetch('/api/elements', { signal: AbortSignal.timeout(10000) })
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        const { elements } = await response.json() as { elements: ServerElement[] }
        if (request !== latest) return
        server = elements
        setFailed(false)
      } catch (error) {
        if (request !== latest) return
        console.error('The review panel could not read the canvas:', error)
        setFailed(true)
      }
      fetching = undefined
      read()
    }
    void fetchServer()
    readyRef.current({
      tabChanged: () => {
        if (fetching || hashElementsVersion(readTabRef.current()) === shownHash) return
        clearTimeout(readTimer)
        readTimer = setTimeout(() => { if (!fetching) read() }, READ_DELAY_MS)
      },
      serverChanged: () => {
        if (fetching !== true) clearTimeout(fetching)
        latest++
        fetching = setTimeout(() => void fetchServer(), READ_DELAY_MS)
      }
    })
    return () => {
      latest = -1
      clearTimeout(readTimer)
      if (fetching !== true) clearTimeout(fetching)
      readyRef.current(null)
    }
  }, [])
  return { list, failed }
}

function ReviewBody({ readTab, onRefreshReady, onShow, onApprove, onDelete }: BodyProps): JSX.Element {
  const { list, failed } = useReviewList(readTab, onRefreshReady)
  const screens = list?.screens ?? []
  return (
    <Sidebar.Tabs>
      <Sidebar.Header>
        <h2 className="review-title">Review</h2>
      </Sidebar.Header>
      <p className="review-summary" role="status">
        {failed ? 'The canvas could not be read. The list may be out of date.'
          : !list ? 'Reading the canvas…'
          : `${screens.filter(s => s.approved).length} of ${screens.length} ${screens.length === 1 ? 'screen' : 'screens'} approved`}
      </p>
      <Sidebar.TabTriggers>
        <Sidebar.TabTrigger tab="screens">{`Screens (${screens.length})`}</Sidebar.TabTrigger>
        <Sidebar.TabTrigger tab="marks">{`Marks (${list?.marks.length ?? 0})`}</Sidebar.TabTrigger>
        <Sidebar.TabTrigger tab="quality">{`Quality (${list?.findings.length ?? 0})`}</Sidebar.TabTrigger>
      </Sidebar.TabTriggers>
      <Sidebar.Tab tab="screens">
        <ul className="review-list">
          {screens.map(s => <ScreenRow key={s.id} screen={s} onShow={onShow} onApprove={onApprove} />)}
        </ul>
      </Sidebar.Tab>
      <Sidebar.Tab tab="marks">
        {list && (list.marks.length > 0
          ? <ul className="review-list">
              {list.marks.map(mark => <MarkRow key={mark.id} mark={mark} onShow={onShow} onDelete={onDelete} />)}
            </ul>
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

function ScreenRow({ screen, onShow, onApprove }: { screen: ReviewScreen } & Pick<BodyProps, 'onShow' | 'onApprove'>): JSX.Element {
  return (
    <li className="review-item">
      <button type="button" className="review-row" title="Show it on the canvas" onClick={() => onShow([screen.id])}>
        <span className="review-text"><strong>{screen.name}</strong></span>
      </button>
      <button type="button" className="review-approve" aria-pressed={screen.approved}
        aria-label={`Approve ${screen.name}`}
        title={screen.approved ? 'Take the approval back' : 'Approve this screen'}
        onClick={() => onApprove(screen)}>
        {screen.approved ? '✓ Approved' : 'Approve'}
      </button>
    </li>
  )
}

function MarkRow({ mark, onShow, onDelete }: { mark: ReviewMark } & Pick<BodyProps, 'onShow' | 'onDelete'>): JSX.Element {
  return (
    <li className="review-item">
      <button type="button" className="review-row" title="Show it on the canvas; Delete removes it"
        onClick={() => onShow([mark.id, ...(mark.targetId ? [mark.targetId] : [])])}
        onKeyDown={event => {
          if (event.key !== 'Delete' && event.key !== 'Backspace') return
          event.nativeEvent.stopPropagation() // the editor deletes what is selected on the same keys
          onDelete(mark.id)
        }}>
        <span className="review-swatch" style={{ backgroundColor: mark.color }} aria-hidden="true" />
        <span className="review-text">
          <strong>{INTENT_LABEL[mark.intent]}{mark.text ? `: ${mark.text}` : ''}</strong>
          <span>{mark.target ? `${mark.relation} ${mark.target}` : 'Not matched to anything'}</span>
          {mark.screen && mark.screen !== mark.target && <small>{mark.screen}</small>}
        </span>
      </button>
      <button type="button" className="review-delete" aria-label="Delete this mark" title="Delete this mark"
        onClick={() => onDelete(mark.id)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75"
          strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3" />
        </svg>
      </button>
    </li>
  )
}

function FindingRow({ finding, onShow }: { finding: ReviewFinding } & Pick<BodyProps, 'onShow'>): JSX.Element {
  return (
    <li className="review-item">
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
