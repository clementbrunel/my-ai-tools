import htm from './vendor/htm.js'

const SVG_TAGS = new Set(['svg', 'defs', 'linearGradient', 'stop', 'g', 'path', 'rect', 'circle', 'ellipse'])

// Appends nodes, nested arrays and text. Strings always become text nodes, never markup.
export function fill(parent, children) {
  for (const c of [children].flat(Infinity)) {
    if (c === null || c === undefined || c === false || c === '') continue
    parent.append(c instanceof Node ? c : String(c))
  }
  return parent
}

function element(tag, attributes, ...children) {
  this[0] = 3 // no node caching in htm: every call must return new nodes
  const el = SVG_TAGS.has(tag)
    ? document.createElementNS('http://www.w3.org/2000/svg', tag)
    : document.createElement(tag)
  for (const [name, value] of Object.entries(attributes || {}))
    if (value !== false && value !== null && value !== undefined) el.setAttribute(name, value === true ? '' : value)
  return fill(el, children)
}

export const html = htm.bind(element)
