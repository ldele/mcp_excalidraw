// What the canvas page's review panel lists (ADR-002: a thin view over the reading): the marks a
// person made, each with the component it was matched to, the lint's findings, and the screens with
// their approval. Ours; the page (frontend/src/ReviewPanel.tsx) runs it on the scene the tab holds.
//
// It decides nothing. Matching, intent, approval and findings are `readWireframe`'s own, so the
// panel cannot disagree with `wireframe`; this only puts them in a person's words, with a name
// where the reading prints an id. Unlike the agent's reading it is not held back until the round is
// sent (ADR-007): the marks are shown to the person who drew them.

import { ServerElement } from '../types.js';
import { AnnotationRelation } from './changes.js';
import { MarkIntent } from './markup-intent.js';
import { LintSeverity } from './wireframe-lint.js';
import { isApprovalId, screenOfApprovalBox } from './approval.js';
import { WireframeNode, readWireframe } from './wireframe.js';

export interface ReviewScreen {
  id: string;
  name: string;
  approved: boolean;
  // The marks that approve it, and its box when that was filled: what to take back.
  approvedBy: string[];
  approvalBoxId?: string;
}

export interface ReviewMark {
  id: string;
  // What the mark asks for. A colour outside the legend's reads as a change (ADR-004).
  intent: MarkIntent;
  color: string;
  // The words of a note; absent for a ring, a stroke or an arrow.
  text?: string;
  // How it was matched, and to what: `Circles` + `button “Save”`. Both absent when nothing matched.
  relation?: string;
  target?: string;
  targetId?: string;
  // The screen the target is on, or is.
  screen?: string;
}

export interface ReviewFinding {
  key: string;
  severity: LintSeverity;
  message: string;
  elementIds: string[];
}

export interface ReviewList {
  screens: ReviewScreen[];
  marks: ReviewMark[];
  findings: ReviewFinding[];
}

const RELATION: Record<AnnotationRelation, string> = {
  'points-at': 'Points at',
  encloses: 'Circles',
  inside: 'Drawn on',
  near: 'Beside'
};

const NAME_MAX = 40;

function quote(text: string): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return `“${flat.length <= NAME_MAX ? flat : `${flat.slice(0, NAME_MAX - 1)}…`}”`;
}

// The first words found inside a component that has none of its own.
function wordsInside(node: WireframeNode): string | undefined {
  for (const child of node.children) {
    const words = child.label ?? wordsInside(child);
    if (words) return words;
  }
  return undefined;
}

function nameOf(node: WireframeNode): string {
  if (node.role === 'screen') return node.label ?? 'a screen with no name';
  if (node.label) return `${node.role} ${quote(node.label)}`;
  const words = wordsInside(node);
  return words ? `${node.role} with ${quote(words)}` : node.role;
}

// The tab's scene as the reading wants it. A tab holds no `origin` and drops our own fields
// (`role`), so those come from the server's copy. What the server has not seen yet is the
// person's, except a label the editor wrote out from its shape, which is whoever's the shape is.
export function sceneInTab(tab: readonly ServerElement[], server: readonly ServerElement[]): ServerElement[] {
  const known = new Map(server.map(el => [el.id, el]));
  const labelled = new Set(tab.map(el => el.containerId).filter(id => typeof id === 'string'));
  return tab.map(el => {
    const mine = known.get(el.id);
    if (mine) {
      const { label, ...rest } = mine;
      // The words a shape was created with are out of date once the tab holds them as a text.
      return { ...rest, ...(label && !labelled.has(el.id) ? { label } : {}), ...el };
    }
    const shape = typeof el.containerId === 'string' ? known.get(el.containerId) : undefined;
    return { ...el, origin: shape?.origin ?? 'human' };
  });
}

export function reviewList(elements: ServerElement[]): ReviewList {
  const model = readWireframe(elements);
  const names = new Map<string, string>();
  const screenOf = new Map<string, WireframeNode>();
  const visit = (node: WireframeNode, screen: WireframeNode | undefined): void => {
    names.set(node.id, nameOf(node));
    if (screen) screenOf.set(node.id, screen);
    for (const child of [...node.children, ...(node.parts ?? [])]) visit(child, screen);
  };
  for (const root of model.roots) visit(root, root.role === 'screen' ? root : undefined);

  const byId = new Map(elements.map(el => [el.id, el]));
  // A tickbox's words are folded into the box, so the tree has no node for them.
  const nameById = (id: string): string => {
    const known = names.get(id);
    if (known) return known;
    const el = byId.get(id);
    return el?.text ? `text ${quote(el.text)}` : el?.type ?? 'a removed element';
  };

  const order = new Map(model.screens.map((screen, i) => [screen.id, i]));
  const place = (mark: ReviewMark): number =>
    order.get(screenOf.get(mark.targetId ?? '')?.id ?? '') ?? order.size;
  const marks = model.markup.map((note): ReviewMark => {
    const screen = note.targetId ? screenOf.get(note.targetId) : undefined;
    return {
      id: note.id,
      intent: note.intent ?? 'change',
      color: byId.get(note.id)?.strokeColor ?? '#1e1e1e',
      ...(note.text ? { text: note.text } : {}),
      ...(note.targetId && note.relation
        ? { targetId: note.targetId, target: nameById(note.targetId), relation: RELATION[note.relation] }
        : {}),
      ...(screen?.label ? { screen: screen.label } : {})
    };
  });
  // By screen, then down the canvas.
  marks.sort((a, b) => place(a) - place(b) || (byId.get(a.id)?.y ?? 0) - (byId.get(b.id)?.y ?? 0));

  const findings = model.lint.map((finding, i): ReviewFinding => ({
    key: `${finding.ruleId}:${finding.elementId}:${finding.relatedId ?? ''}:${i}`,
    severity: finding.severity,
    message: finding.message.replace(/\[([^\]]+)\]/g, (whole, id: string) => byId.has(id) ? nameById(id) : whole)
      .replace(/^./, first => first.toUpperCase()),
    elementIds: [finding.elementId, ...(finding.relatedId ? [finding.relatedId] : [])]
  }));
  findings.sort((a, b) => Number(a.severity === 'advisory') - Number(b.severity === 'advisory'));

  const boxes = elements.filter(el => isApprovalId(el.id));
  const places = model.screens.map(screen => ({ id: screen.id, box: screen.box }));
  const boxByScreen = new Map(boxes.map(box => [screenOfApprovalBox(box, places)?.id, box.id]));

  return {
    screens: model.screens.map((screen): ReviewScreen => {
      const approvalBoxId = boxByScreen.get(screen.id);
      return {
        id: screen.id,
        name: nameOf(screen),
        approved: screen.approval === 'approved',
        approvedBy: screen.approvedBy ?? [],
        ...(approvalBoxId ? { approvalBoxId } : {})
      };
    }),
    marks,
    findings
  };
}
