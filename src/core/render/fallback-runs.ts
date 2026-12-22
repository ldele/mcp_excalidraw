import { hasGlyph, measureTextWidth } from './text-metrics.js';

// Keep a label in its own face when one of its characters is not in it.
//
// resvg picks fonts per text chunk: when the chosen face lacks one glyph and another face on the
// machine has every glyph of the chunk, the whole chunk is redrawn in that other face. So
// "◔ Goals" in Helvetica came out in a serif and "¶ Front matter" in a monospace, and which one
// depended on the machine. An absolute `x` starts a new chunk, so each run the bundled face
// cannot draw is given a chunk of its own, placed where the measured text before it ends.
//
// Applied to the PNG path only: a browser showing the SVG already falls back glyph by glyph.

const TEXT = /<text\b([^>]*)>([^<]*)<\/text>/g;

// Scripts read right to left are reordered across a whole line; cutting it would reorder the runs.
const RIGHT_TO_LEFT = /[\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc]/;

// Drawn width of a character no bundled face has, in em. text-metrics.ts reserves less (0.6) for
// the same symbols, because that is what the layout was sized with; the widest common ones (⌘, ⌨)
// fill about this much, and a run placed by the smaller figure touched the letter after it.
const SYMBOL_EM = 1;
const FULL_WIDTH_FROM = 0x2e80;

interface Run { text: string; covered: boolean }

function unescapeXml(text: string): string {
  return text
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, '\u00a0').replace(/&amp;/g, '&');
}

function escapeXml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Joiners and variation selectors belong to the character before them, whichever face draws it.
function isMark(cp: number): boolean {
  return cp === 0x200d || (cp >= 0xfe00 && cp <= 0xfe0f) || (cp >= 0x0300 && cp <= 0x036f);
}

export function splitRuns(text: string, font: string): Run[] {
  const runs: Run[] = [];
  for (const ch of text) {
    const last = runs[runs.length - 1];
    const covered = isMark(ch.codePointAt(0)!) && last ? last.covered : hasGlyph(ch, font);
    if (last && last.covered === covered) last.text += ch;
    else runs.push({ text: ch, covered });
  }
  return runs;
}

function widthOf(run: Run, font: string, fontSize: number): number {
  if (run.covered) return measureTextWidth(run.text, font);
  let em = 0;
  for (const ch of run.text) {
    const cp = ch.codePointAt(0)!;
    if (!isMark(cp)) em += cp >= FULL_WIDTH_FROM ? 1 : SYMBOL_EM;
  }
  return em * fontSize;
}

/** Rewrites each `<text>` holding both kinds of character into one chunk per run. */
export function isolateFallbackRuns(svg: string): string {
  return svg.replace(TEXT, (whole, attributes: string, content: string) => {
    const text = unescapeXml(content);
    const attr = (name: string): string | undefined => attributes.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];
    const fontSize = parseFloat(attr('font-size') ?? '');
    const x = parseFloat(attr('x') ?? '');
    const family = attr('font-family');
    if (!family || !Number.isFinite(fontSize) || !Number.isFinite(x) || RIGHT_TO_LEFT.test(text)) return whole;

    const font = `${fontSize}px ${family}`;
    const runs = splitRuns(text, font);
    if (runs.length < 2) return whole;

    const widths = runs.map(run => widthOf(run, font, fontSize));
    const total = widths.reduce((sum, width) => sum + width, 0);
    const anchor = attr('text-anchor') ?? 'start';
    let at = anchor === 'middle' ? x - total / 2 : anchor === 'end' ? x - total : x;

    const chunks = runs.map((run, i) => {
      // Leading spaces are part of the position: a chunk's own are collapsed by the rasterizer.
      const lead = run.text.length - run.text.trimStart().length;
      const start = at + (lead > 0 ? measureTextWidth(run.text.slice(0, lead), font) : 0);
      at += widths[i]!;
      return `<tspan x="${Math.round(start * 1000) / 1000}">${escapeXml(run.text.trimStart())}</tspan>`;
    });
    const startAnchored = /\stext-anchor="/.test(attributes)
      ? attributes.replace(/(\stext-anchor=")[^"]*"/, '$1start"')
      : attributes;
    return `<text${startAnchored}>${chunks.join('')}</text>`;
  });
}
