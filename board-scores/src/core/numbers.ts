/* What is typed in a score field */
export const isNumber = (x: string | number) => x !== '' && Number.isFinite(+x)
export const isCount = (x: string | number) => isNumber(x) && Number.isInteger(+x) && +x >= 0
