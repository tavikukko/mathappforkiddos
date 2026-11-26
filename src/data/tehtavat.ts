import { frac } from '../math/frac'
import { type Equation, type Op, equationText, makeEq } from '../math/equation'

/*
 * TEHTÄVÄT
 * ========
 * Uusia tehtäviä voi lisätä kahdella tavalla:
 *
 * 1) Lisää valmis tehtävä tason `tehtavat`-listaan apufunktioilla, esim.
 *      yhtalo5(3, 4, 5, 2)   →   3x/4 + 5 = 2
 *    Tehtävä arvotaan aina: välillä valmiista listasta, välillä
 *    `uusi()`-funktiolla luotuna. Viimeisimpiä tehtäviä ei toisteta heti.
 *
 * 2) Lisää kokonaan uusi taso `TASOT`-listaan.
 *
 * Merkinnät: a = x:n kerroin, b = nimittäjä, k = lisättävä luku, c = oikea puoli.
 */

const add = (k: number): Op => ({ kind: 'add', k: frac(k) })
const div = (b: number): Op => ({ kind: 'mul', k: frac(1, b) })

/** ax/b = c */
export const yhtalo1 = (a: number, b: number, c: number) => makeEq(frac(a, b), [], frac(c))
/** x/b + k = c */
export const yhtalo2 = (b: number, k: number, c: number) => makeEq(frac(1, b), [add(k)], frac(c))
/** (x + k)/b = c */
export const yhtalo3 = (k: number, b: number, c: number) => makeEq(frac(1), [add(k), div(b)], frac(c))
/** (ax + k)/b = c */
export const yhtalo4 = (a: number, k: number, b: number, c: number) =>
  makeEq(frac(a), [add(k), div(b)], frac(c))
/** ax/b + k = c (a voi olla negatiivinen) */
export const yhtalo5 = (a: number, b: number, k: number, c: number) =>
  makeEq(frac(a, b), [add(k)], frac(c))

// ---------- arpominen ----------

const rnd = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1))
const rndNz = (min: number, max: number) => {
  let v = 0
  while (v === 0) v = rnd(min, max)
  return v
}
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a))

export interface Taso {
  id: number
  otsikko: string
  muoto: string
  tehtavat: Equation[]
  uusi: () => Equation
}

export const TASOT: Taso[] = [
  {
    id: 1,
    otsikko: 'Taso 1',
    muoto: 'ax/b = c',
    tehtavat: [yhtalo1(2, 3, 6), yhtalo1(3, 5, 6), yhtalo1(5, 2, -10)],
    uusi: () => {
      let a, b
      do {
        a = rnd(2, 5)
        b = rnd(2, 7)
      } while (gcd(a, b) !== 1)
      const m = rndNz(-5, 6)
      return yhtalo1(a, b, a * m)
    },
  },
  {
    id: 2,
    otsikko: 'Taso 2',
    muoto: 'x/b − k = c',
    tehtavat: [yhtalo2(2, -3, 1), yhtalo2(3, 2, 5), yhtalo2(4, -1, -2)],
    uusi: () => {
      const b = rnd(2, 6)
      const k = rndNz(-9, 9)
      const m = rndNz(-6, 6)
      return yhtalo2(b, k, m + k)
    },
  },
  {
    id: 3,
    otsikko: 'Taso 3',
    muoto: '(x − k)/b = c',
    tehtavat: [yhtalo3(-4, 2, -3), yhtalo3(5, 3, 2), yhtalo3(-1, 4, -2)],
    uusi: () => yhtalo3(rndNz(-9, 9), rnd(2, 5), rndNz(-6, 6)),
  },
  {
    id: 4,
    otsikko: 'Taso 4',
    muoto: '(ax + k)/b = c',
    tehtavat: [yhtalo4(4, 2, 5, 1), yhtalo4(2, -3, 4, -1), yhtalo4(3, 1, 2, 5)],
    uusi: () => {
      for (;;) {
        const a = rnd(2, 5)
        const k = rndNz(-9, 9)
        const b = rnd(2, 6)
        const c = rndNz(-5, 5)
        const top = c * b - k
        // ratkaisu kokonaisluku tai puolikas
        if (top % a === 0 || (2 * top) % a === 0) return yhtalo4(a, k, b, c)
      }
    },
  },
  {
    id: 5,
    otsikko: 'Taso 5',
    muoto: 'ax/b + k = c',
    tehtavat: [yhtalo5(3, 4, 5, 2), yhtalo5(2, 3, -1, 3), yhtalo5(5, 2, 4, -1)],
    uusi: () => {
      let a, b
      do {
        a = rnd(2, 5)
        b = rnd(2, 6)
      } while (gcd(a, b) !== 1)
      const k = rndNz(-9, 9)
      const m = rndNz(-4, 4)
      return yhtalo5(a, b, k, a * m + k)
    },
  },
  {
    id: 6,
    otsikko: 'Taso 6',
    muoto: '−ax/b + k = c',
    tehtavat: [yhtalo5(-2, 5, 1, -1), yhtalo5(-3, 2, -4, 2), yhtalo5(-1, 3, 2, 4)],
    uusi: () => {
      let a, b
      do {
        a = rnd(1, 5)
        b = rnd(2, 6)
      } while (gcd(a, b) !== 1)
      const k = rndNz(-9, 9)
      const m = rndNz(-4, 4)
      return yhtalo5(-a, b, k, -a * m + k)
    },
  },
]

// ---------- tehtävän arvonta ----------

const MUISTI = 10 // näin monta viimeisintä tehtävää tasoa kohden vältetään
const AVAIN = 'murtoyhtalot-viimeisimmat'

let paivakirja: Record<string, string[]> | null = null

function luePaivakirja(): Record<string, string[]> {
  if (!paivakirja) {
    try {
      paivakirja = JSON.parse(localStorage.getItem(AVAIN) ?? '{}') ?? {}
    } catch {
      paivakirja = {}
    }
  }
  return paivakirja!
}

/** Arpoo tasolle tehtävän, joka ei ole viimeisimpien joukossa. */
export function arvoTehtava(taso: Taso): Equation {
  const kirja = luePaivakirja()
  const viimeisimmat = kirja[taso.id] ?? []
  let valittu = taso.uusi()
  for (let i = 0; i < 50; i++) {
    const ehdokas =
      taso.tehtavat.length > 0 && Math.random() < 0.3
        ? taso.tehtavat[Math.floor(Math.random() * taso.tehtavat.length)]
        : taso.uusi()
    valittu = ehdokas
    if (!viimeisimmat.includes(equationText(ehdokas))) break
  }
  kirja[taso.id] = [equationText(valittu), ...viimeisimmat].slice(0, MUISTI)
  try {
    localStorage.setItem(AVAIN, JSON.stringify(kirja))
  } catch {
    // ei tallennusta (esim. yksityinen selaus) – arvonta toimii silti
  }
  return valittu
}
