import { wordBounds } from "./word-at";

/** Parts of a row's text that are decoration, not log content: never part of a word nor of a copy. */
const DECORATION = ".fold-badge, .log-ellipsis";

function textNodesOf(root: Element): Text[] {
  const nodes: Text[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.parentElement?.closest(DECORATION)) nodes.push(n as Text);
  }
  return nodes;
}

function rectsContain(range: Range, x: number, y: number): boolean {
  const slack = 1;
  for (const r of Array.from(range.getClientRects())) {
    if (x >= r.left - slack && x <= r.right + slack && y >= r.top - slack && y <= r.bottom + slack) return true;
  }
  return false;
}

/** The caret position under a point (Chromium's `caretRangeFromPoint`, or the standard one when present). */
function caretAt(x: number, y: number): { node: Node; offset: number } | undefined {
  if (typeof document.caretPositionFromPoint === "function") {
    const pos = document.caretPositionFromPoint(x, y);
    return pos ? { node: pos.offsetNode, offset: pos.offset } : undefined;
  }
  const range = document.caretRangeFromPoint?.(x, y);
  return range ? { node: range.startContainer, offset: range.startOffset } : undefined;
}

/** Text nodes of a row's `.log-text` and where each starts in the row's text (the nodes concatenated). */
function layout(logText: Element): { nodes: Text[]; starts: number[]; full: string } {
  const nodes = textNodesOf(logText);
  const starts: number[] = [];
  let full = "";
  for (const n of nodes) {
    starts.push(full.length);
    full += n.data;
  }
  return { nodes, starts, full };
}

/**
 * Column (offset in the row's text) of the caret under a point, when that caret falls in the text of
 * `logText`; undefined elsewhere (gutter, decorations, another row).
 */
export function columnAt(x: number, y: number, logText: Element): number | undefined {
  return caretColumn(x, y, logText, layout(logText));
}

function caretColumn(x: number, y: number, logText: Element, { nodes, starts }: ReturnType<typeof layout>): number | undefined {
  const caret = caretAt(x, y);
  if (!caret || caret.node.nodeType !== Node.TEXT_NODE || !logText.contains(caret.node)) return undefined;
  const index = nodes.indexOf(caret.node as Text);
  return index < 0 ? undefined : starts[index]! + caret.offset;
}

/** Bounds `[start, end)` of the word of `logText` under a point; undefined on blanks, separators or past the end of the line. */
export function wordAt(x: number, y: number, logText: Element): [number, number] | undefined {
  const text = layout(logText);
  const col = caretColumn(x, y, logText, text);
  if (col === undefined) return undefined;
  const { nodes, starts, full } = text;
  const bounds = wordBounds(full, col);
  if (!bounds) return undefined;

  // global offset -> (node, offset); an end falling on a node boundary stays in the earlier node
  const locate = (at: number, isEnd: boolean): { node: Text; offset: number } => {
    for (let i = nodes.length - 1; i >= 0; i--) {
      const start = starts[i]!;
      if (isEnd ? at > start : at >= start) return { node: nodes[i]!, offset: at - start };
    }
    return { node: nodes[0]!, offset: 0 };
  };
  const from = locate(bounds[0], false);
  const to = locate(bounds[1], true);
  const range = document.createRange();
  range.setStart(from.node, from.offset);
  range.setEnd(to.node, to.offset);
  // `caretRangeFromPoint` answers with the nearest caret even far from the text: the point must be on the word
  return rectsContain(range, x, y) ? bounds : undefined;
}
