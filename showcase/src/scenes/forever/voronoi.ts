// Régions de la carte : cellule de Voronoï de chaque zone (découpage de Sutherland–Hodgman du cadre par
// les médiatrices), ensuite découpée par la côte via un clipPath SVG. Pas de dépendance externe.
type P = [number, number]

function clip(poly: P[], a: P, n: P): P[] {
  // garde les points p tels que (p - a) · n <= 0
  const side = (p: P) => (p[0] - a[0]) * n[0] + (p[1] - a[1]) * n[1]
  const out: P[] = []
  poly.forEach((cur, i) => {
    const prev = poly[(i + poly.length - 1) % poly.length]
    const sc = side(cur), sp = side(prev)
    if (sc <= 0) {
      if (sp > 0) out.push(cross(prev, cur, sp, sc))
      out.push(cur)
    } else if (sp <= 0) out.push(cross(prev, cur, sp, sc))
  })
  return out
}

const cross = (p: P, q: P, sp: number, sq: number): P => {
  const t = sp / (sp - sq)
  return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]
}

/** Polygone de chaque site, dans le rectangle [0, w] × [0, h]. */
export function cells(sites: P[], w: number, h: number): P[][] {
  return sites.map((s, i) => {
    let poly: P[] = [[0, 0], [w, 0], [w, h], [0, h]]
    sites.forEach((o, j) => {
      if (i === j) return
      poly = clip(poly, [(s[0] + o[0]) / 2, (s[1] + o[1]) / 2], [o[0] - s[0], o[1] - s[1]])
    })
    return poly
  })
}

export const toPath = (poly: P[]) => 'M' + poly.map((p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`).join(' L') + ' Z'
