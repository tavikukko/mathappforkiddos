import { describe, expect, it } from 'vitest'
import { frac, parseNumber, fracText } from './frac'
import {
  type Action,
  type Equation,
  applyAction,
  checkAnswer,
  equationText,
  hint,
  solve,
} from './equation'
import { TASOT, yhtalo1, yhtalo2, yhtalo3, yhtalo4, yhtalo5 } from '../data/tehtavat'

const A = (kind: Action['kind'], v: number, d = 1): Action => ({ kind, value: frac(v, d) })

function run(e: Equation, actions: Action[]) {
  const texts: string[] = []
  let cur = e
  let solved = false
  for (const a of actions) {
    const r = applyAction(cur, a)
    if (!r.ok) throw new Error(r.error)
    cur = r.eq
    solved = r.solved
    texts.push(equationText(cur))
  }
  return { cur, texts, solved }
}

describe('esimerkit', () => {
  it('näyttää yhtälöt oikein', () => {
    expect(equationText(yhtalo1(2, 3, 6))).toBe('2x/3 = 6')
    expect(equationText(yhtalo2(2, -3, 1))).toBe('x/2 − 3 = 1')
    expect(equationText(yhtalo3(-4, 2, -3))).toBe('(x − 4)/2 = −3')
    expect(equationText(yhtalo4(2, -3, 4, -1))).toBe('(2x − 3)/4 = −1')
    expect(equationText(yhtalo4(4, 2, 5, 1))).toBe('(4x + 2)/5 = 1')
    expect(equationText(yhtalo5(3, 4, 5, 2))).toBe('3x/4 + 5 = 2')
    expect(equationText(yhtalo5(-2, 5, 1, -1))).toBe('−2x/5 + 1 = −1')
  })

  it('x/2 − 3 = 1 → x = 8', () => {
    const r = run(yhtalo2(2, -3, 1), [A('lisaa', 3), A('kerro', 2)])
    expect(r.texts).toEqual(['x/2 = 4', 'x = 8'])
    expect(r.solved).toBe(true)
  })

  it('(2x − 3)/4 = −1 → x = −1/2', () => {
    const r = run(yhtalo4(2, -3, 4, -1), [A('kerro', 4), A('lisaa', 3), A('jaa', 2)])
    expect(r.texts).toEqual(['2x − 3 = −4', '2x = −1', 'x = −1/2'])
  })

  it('3x/4 + 5 = 2: reitti 1, vähennä ensin', () => {
    const r = run(yhtalo5(3, 4, 5, 2), [A('vahenna', 5), A('kerro', 4), A('jaa', 3)])
    expect(r.texts).toEqual(['3x/4 = −3', '3x = −12', 'x = −4'])
  })

  it('3x/4 + 5 = 2: reitti 2, kerro ensin', () => {
    const r = run(yhtalo5(3, 4, 5, 2), [A('kerro', 4), A('vahenna', 20), A('jaa', 3)])
    expect(r.texts).toEqual(['3x + 20 = 8', '3x = −12', 'x = −4'])
    const first = applyAction(yhtalo5(3, 4, 5, 2), A('kerro', 4))
    expect(first.ok && first.progress).toBe('closer')
    expect(first.ok && first.notes.join(' ')).toContain('5 · 4 = 20')
  })

  it('x/2 − 3 = 1: myös kertominen ensin kelpaa', () => {
    const r = run(yhtalo2(2, -3, 1), [A('kerro', 2), A('lisaa', 6)])
    expect(r.texts).toEqual(['x − 6 = 2', 'x = 8'])
  })

  it('2x/3 = 6 molemmat järjestykset', () => {
    expect(run(yhtalo1(2, 3, 6), [A('kerro', 3), A('jaa', 2)]).texts).toEqual(['2x = 18', 'x = 9'])
    expect(run(yhtalo1(2, 3, 6), [A('jaa', 2), A('kerro', 3)]).texts).toEqual(['x/3 = 3', 'x = 9'])
  })

  it('−2x/5 + 1 = −1 → x = 5', () => {
    const r = run(yhtalo5(-2, 5, 1, -1), [A('vahenna', 1), A('kerro', 5), A('jaa', -2)])
    expect(r.texts).toEqual(['−2x/5 = −2', '−2x = −10', 'x = 5'])
  })

  it('(x − 4)/2 = −3 ja (4x + 2)/5 = 1', () => {
    expect(run(yhtalo3(-4, 2, -3), [A('kerro', 2), A('lisaa', 4)]).texts).toEqual(['x − 4 = −6', 'x = −2'])
    expect(run(yhtalo4(4, 2, 5, 1), [A('kerro', 5), A('vahenna', 2), A('jaa', 4)]).cur.rhs).toEqual(frac(3, 4))
  })
})

describe('ohjaus', () => {
  it('kauemmas vievä askel tunnistetaan', () => {
    const r = applyAction(yhtalo3(-4, 2, -3), A('lisaa', 4))
    expect(r.ok && r.progress).toBe('farther')
    const s = applyAction(yhtalo1(2, 3, 6), A('kerro', 2))
    expect(s.ok && s.progress).toBe('same')
  })

  it('nollalla jakaminen ja kertominen estetään', () => {
    expect(applyAction(yhtalo1(2, 3, 6), A('jaa', 0)).ok).toBe(false)
    expect(applyAction(yhtalo1(2, 3, 6), A('kerro', 0)).ok).toBe(false)
  })

  it('vihjeet', () => {
    const h = hint(yhtalo4(2, -3, 4, -1))
    expect(h.text).toContain('koko osoittaja 2x − 3 jaetaan luvulla 4')
    expect(h.action).toEqual(A('kerro', 4))
    expect(hint(yhtalo2(2, -3, 1)).text).toContain('murtoluvun vieressä')
    expect(hint(yhtalo2(2, -3, 1)).action).toEqual(A('lisaa', 3))
  })

  it('koko ratkaisu', () => {
    const steps = solve(yhtalo4(2, -3, 4, -1))
    expect(steps.map((s) => equationText(s.eq))).toEqual(['2x − 3 = −4', '2x = −1', 'x = −1/2'])
  })

  it('kaikki tasot ratkeavat, myös arvotut', () => {
    for (const t of TASOT) {
      const all = [...t.tehtavat, ...Array.from({ length: 200 }, t.uusi)]
      for (const e of all) {
        const steps = solve(e)
        expect(steps.length).toBeGreaterThan(0)
        const last = steps[steps.length - 1].eq
        expect(last.lhs.ops.length).toBe(0)
        expect(last.lhs.coef).toEqual(frac(1))
      }
    }
  })
})

describe('vastausmuodot', () => {
  it('samanarvoiset muodot hyväksytään', () => {
    const ans = frac(-1, 2)
    for (const s of ['-1/2', '−1/2', '-0,5', '-0.5', ' - 0,5 ', 'x = -1/2', '-2/4', '1/-2', '-,5']) {
      expect(checkAnswer(s, ans), s).toBe('correct')
    }
    expect(checkAnswer('0.5', ans)).toBe('wrong')
    expect(checkAnswer('abc', ans)).toBe('invalid')
    expect(checkAnswer('8', frac(8))).toBe('correct')
    expect(checkAnswer('8,0', frac(8))).toBe('correct')
    expect(checkAnswer('0,33', frac(1, 3))).toBe('approx')
    expect(checkAnswer('0,75', frac(3, 4))).toBe('correct')
  })

  it('lukujen jäsennys', () => {
    expect(fracText(parseNumber('2,25')!)).toBe('9/4')
    expect(parseNumber('1/0')).toBeNull()
  })
})

describe('arvonta', () => {
  it('ei toista viimeisimpiä tehtäviä peräkkäin', async () => {
    const { arvoTehtava } = await import('../data/tehtavat')
    for (const t of TASOT) {
      const texts = Array.from({ length: 30 }, () => equationText(arvoTehtava(t)))
      for (let i = 1; i < texts.length; i++) {
        expect(texts.slice(Math.max(0, i - 10), i)).not.toContain(texts[i])
      }
    }
  })
})
