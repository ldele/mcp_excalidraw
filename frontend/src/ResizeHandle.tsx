import React, { useRef } from 'react'

// Fork (ADR-002): the review panel's left edge, dragged to widen it. The arrow keys move it too, and
// a double click puts the first width back. The page's styles keep the result inside the window.

export const DEFAULT_WIDTH = 302
const MIN_WIDTH = 260
const KEY_STEP = 24
// Excalidraw draws a sidebar this much narrower than the width it is given.
const SIDEBAR_GAP = 8
const STORAGE_KEY = 'excalidraw-canvas-review-width'

export function savedWidth(): number {
  try {
    const saved = Number(window.localStorage?.getItem(STORAGE_KEY))
    return saved >= MIN_WIDTH ? saved : DEFAULT_WIDTH
  } catch {
    return DEFAULT_WIDTH
  }
}

interface Props {
  // Called through a drag; the width is saved when the drag ends.
  onResize: (width: number) => void
}

export function ResizeHandle({ onResize }: Props): JSX.Element {
  const widthRef = useRef<number | null>(null)

  const resize = (width: number): void => {
    widthRef.current = Math.max(MIN_WIDTH, Math.round(width))
    onResize(widthRef.current)
  }
  const save = (): void => {
    if (widthRef.current === null) return
    try {
      window.localStorage?.setItem(STORAGE_KEY, String(widthRef.current))
    } catch (error) {
      console.warn('Failed to save the review panel width:', error)
    }
  }
  // What is on screen, which the window may have kept narrower than what was asked for.
  const shownWidth = (handle: HTMLElement): number =>
    handle.parentElement!.getBoundingClientRect().width + SIDEBAR_GAP

  return (
    <div
      className="review-resize"
      role="separator"
      aria-orientation="vertical"
      aria-label="Panel width"
      tabIndex={0}
      title="Drag to widen; double click to reset"
      onPointerDown={event => {
        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={event => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
        const right = event.currentTarget.parentElement!.getBoundingClientRect().right
        resize(right - event.clientX + SIDEBAR_GAP)
      }}
      onPointerUp={save}
      onDoubleClick={() => { resize(DEFAULT_WIDTH); save() }}
      onKeyDown={event => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
        event.preventDefault()
        event.nativeEvent.stopPropagation() // the editor moves what is selected with the same keys
        resize(shownWidth(event.currentTarget) + (event.key === 'ArrowLeft' ? KEY_STEP : -KEY_STEP))
        save()
      }}
    />
  )
}
