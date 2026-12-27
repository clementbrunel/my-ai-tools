export const COLORS = ['#e0443e', '#3d7fe0', '#3f9b4f', '#f2b820', '#8e5bd0', '#f07f2e', '#19a3a3', '#e05c9c']
export const colorOf = (c: number) => COLORS[c % COLORS.length]

export const points = (n: number) => n + (Math.abs(n) > 1 ? ' points' : ' point')
export const joinNames = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' et ' + a.at(-1))
