// Tarkat murtoluvut: kaikki laskenta tehdään kokonaislukujen osamäärinä,
// jotta pyöristysvirheet eivät vaikuta vastausten tarkistamiseen.

export interface Frac {
  readonly n: number // osoittaja
  readonly d: number // nimittäjä, aina > 0
}

function gcd(a: number, b: number): number {
  a = Math.abs(a)
  b = Math.abs(b)
  while (b) [a, b] = [b, a % b]
  return a || 1
}

export function frac(n: number, d = 1): Frac {
  if (d === 0) throw new Error('Nimittäjä ei voi olla nolla')
  if (d < 0) {
    n = -n
    d = -d
  }
  const g = gcd(n, d)
  return { n: n / g + 0, d: d / g }
}

export const ZERO = frac(0)
export const ONE = frac(1)

export const add = (a: Frac, b: Frac) => frac(a.n * b.d + b.n * a.d, a.d * b.d)
export const sub = (a: Frac, b: Frac) => frac(a.n * b.d - b.n * a.d, a.d * b.d)
export const mul = (a: Frac, b: Frac) => frac(a.n * b.n, a.d * b.d)
export const div = (a: Frac, b: Frac) => frac(a.n * b.d, a.d * b.n)
export const neg = (a: Frac) => frac(-a.n, a.d)
export const eq = (a: Frac, b: Frac) => a.n === b.n && a.d === b.d
export const isZero = (a: Frac) => a.n === 0
export const isInt = (a: Frac) => a.d === 1
export const isOne = (a: Frac) => a.n === 1 && a.d === 1
export const abs = (a: Frac) => frac(Math.abs(a.n), a.d)

const MINUS = '−'

/** Tekstimuoto, esim. "−1/2" tai "4". */
export function fracText(a: Frac): string {
  const s = a.n < 0 ? MINUS : ''
  const n = Math.abs(a.n)
  return a.d === 1 ? `${s}${n}` : `${s}${n}/${a.d}`
}

/** Tekstimuoto suluissa, jos negatiivinen: "(−3)". */
export function fracTextParen(a: Frac): string {
  return a.n < 0 ? `(${fracText(a)})` : fracText(a)
}

/**
 * Lukee oppilaan kirjoittaman luvun. Hyväksyy mm. 4, -3, −3, 1/2, -1/2,
 * -0,5, -0.5, 2,25 sekä alun "x =".
 */
export function parseNumber(input: string): Frac | null {
  let s = input
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/\s+/g, '')
    .replace(/^x=/i, '')
    .replace(',', '.')
  if (s.startsWith('+')) s = s.slice(1)
  let m = /^(-?)(\d+)\/(-?)(\d+)$/.exec(s)
  if (m) {
    const d = Number(m[4])
    if (d === 0) return null
    const sign = (m[1] ? -1 : 1) * (m[3] ? -1 : 1)
    return frac(sign * Number(m[2]), d)
  }
  m = /^(-?)(\d*)(?:\.(\d+))?$/.exec(s)
  if (m && (m[2] || m[3])) {
    const decimals = m[3] ?? ''
    if (decimals.length > 8) return null
    const n = Number((m[2] || '0') + decimals)
    const value = frac(n, 10 ** decimals.length)
    return m[1] ? neg(value) : value
  }
  return null
}
