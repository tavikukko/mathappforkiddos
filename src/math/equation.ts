import {
  type Frac,
  ONE,
  abs,
  add,
  div,
  eq,
  frac,
  fracText,
  fracTextParen,
  isOne,
  isZero,
  mul,
  neg,
  parseNumber,
} from './frac'

/**
 * Yhtälön vasen puoli kuvataan "kerroksina":
 *   alussa termi  coef · x  (esim. 2x/3 → coef = 2/3)
 *   sen jälkeen järjestyksessä tehdyt laskutoimitukset (ops).
 *
 * Esim. (2x − 3)/4  =  coef 2, ops [lisää −3, kerro 1/4]
 *       x/2 − 3     =  coef 1/2, ops [lisää −3]
 *
 * Ratkaiseminen = kerrosten purkaminen takaperin.
 */
export type Op = { kind: 'add'; k: Frac } | { kind: 'mul'; k: Frac }

export interface Lhs {
  coef: Frac
  ops: Op[]
}

export interface Equation {
  lhs: Lhs
  rhs: Frac
}

export type ActionKind = 'lisaa' | 'vahenna' | 'kerro' | 'jaa'

export interface Action {
  kind: ActionKind
  value: Frac
}

export type Progress = 'closer' | 'same' | 'farther'

export type StepResult =
  | { ok: false; error: string }
  | { ok: true; eq: Equation; notes: string[]; progress: Progress; solved: boolean }

const MINUS = '−'
const MAX_OPS = 4
const MAX_NUM = 1_000_000

// ---------- tekstimuodot ----------

export function termText(coef: Frac): string {
  const sign = coef.n < 0 ? MINUS : ''
  const a = Math.abs(coef.n)
  const top = a === 1 ? 'x' : `${a}x`
  return coef.d === 1 ? `${sign}${top}` : `${sign}${top}/${coef.d}`
}

function isCompound(lhs: Lhs) {
  return lhs.ops.length > 0
}

export function lhsText(lhs: Lhs): string {
  let text = termText(lhs.coef)
  lhs.ops.forEach((op, i) => {
    const prev: Lhs = { coef: lhs.coef, ops: lhs.ops.slice(0, i) }
    if (op.kind === 'add') {
      text = op.k.n < 0 ? `${text} ${MINUS} ${fracText(abs(op.k))}` : `${text} + ${fracText(op.k)}`
    } else {
      const p = op.k.n
      const q = op.k.d
      const inner = isCompound(prev) ? `(${text})` : text
      const sign = p < 0 ? MINUS : ''
      const pa = Math.abs(p)
      const top = pa === 1 ? inner : `${pa}${inner}`
      text = q === 1 ? `${sign}${top}` : `${sign}${top}/${q}`
    }
  })
  return text
}

export function equationText(e: Equation): string {
  return `${lhsText(e.lhs)} = ${fracText(e.rhs)}`
}

export function opSymbol(a: Action): string {
  const v = a.value
  switch (a.kind) {
    case 'lisaa':
      return `+ ${fracTextParen(v)}`
    case 'vahenna':
      return `${MINUS} ${fracTextParen(v)}`
    case 'kerro':
      return `· ${fracTextParen(v)}`
    case 'jaa':
      return `: ${fracTextParen(v)}`
  }
}

export function actionText(a: Action): string {
  const v = fracText(a.value)
  switch (a.kind) {
    case 'lisaa':
      return `Lisää ${v} molemmille puolille`
    case 'vahenna':
      return `Vähennä ${v} molemmilta puolilta`
    case 'kerro':
      return `Kerro molemmat puolet luvulla ${v}`
    case 'jaa':
      return `Jaa molemmat puolet luvulla ${v}`
  }
}

// ---------- vaikeusmitta ----------

function coefCost(c: Frac): number {
  if (isOne(c)) return 0
  let cost = (Math.abs(c.n) !== 1 ? 1 : 0) + (c.d !== 1 ? 1 : 0)
  if (cost === 0) cost = 1 // −x
  return cost
}

/** Kuinka monta laskutoimitusta vähintään vielä tarvitaan (karkea arvio). */
export function cost(lhs: Lhs): number {
  let c = coefCost(lhs.coef)
  for (const op of lhs.ops) c += op.kind === 'add' ? 1 : coefCost(op.k)
  return c
}

export function isSolved(e: Equation) {
  return isOne(e.lhs.coef) && e.lhs.ops.length === 0
}

// ---------- muunnokset ----------

function addToLhs(lhs: Lhs, c: Frac, notes: string[]): Lhs {
  const ops = [...lhs.ops]
  const last = ops[ops.length - 1]
  if (last && last.kind === 'add') {
    const k = add(last.k, c)
    const sym = c.n < 0 ? `${MINUS} ${fracText(abs(c))}` : `+ ${fracText(c)}`
    if (isZero(k)) {
      notes.push(`${fracText(last.k)} ${sym} = 0, joten luku ${fracText(last.k)} häviää vasemmalta.`)
      ops.pop()
    } else {
      notes.push(`Vasemmalla luvut yhdistyvät: ${fracText(last.k)} ${sym} = ${fracText(k)}.`)
      ops[ops.length - 1] = { kind: 'add', k }
    }
  } else {
    ops.push({ kind: 'add', k: c })
  }
  return { coef: lhs.coef, ops }
}

function mulLhs(lhs: Lhs, c: Frac, cancels: string[]): Lhs {
  const ops = [...lhs.ops]
  const last = ops[ops.length - 1]
  if (!last) {
    return { coef: mul(lhs.coef, c), ops }
  }
  if (last.kind === 'add') {
    ops.pop()
    const rest = mulLhs({ coef: lhs.coef, ops }, c, cancels)
    const k = mul(last.k, c)
    return { coef: rest.coef, ops: [...rest.ops, { kind: 'add', k }] }
  }
  const k = mul(last.k, c)
  if (isOne(k)) {
    ops.pop()
    cancels.push(
      last.k.n === 1
        ? `Jakaminen luvulla ${last.k.d} ja kertominen luvulla ${last.k.d} kumoavat toisensa.`
        : 'Laskutoimitukset kumoavat toisensa.',
    )
  } else {
    ops[ops.length - 1] = { kind: 'mul', k }
  }
  return { coef: lhs.coef, ops }
}

function tooBig(e: Equation): boolean {
  const nums = [e.rhs, e.lhs.coef, ...e.lhs.ops.map((o) => o.k)]
  return nums.some((f) => Math.abs(f.n) > MAX_NUM || f.d > MAX_NUM)
}

export function applyAction(e: Equation, a: Action): StepResult {
  const v = a.value
  if ((a.kind === 'kerro' || a.kind === 'jaa') && isZero(v)) {
    return {
      ok: false,
      error:
        a.kind === 'jaa'
          ? 'Nollalla ei voi jakaa.'
          : 'Nollalla kertominen ei käy: molemmista puolista tulisi 0 ja x katoaisi.',
    }
  }
  if ((a.kind === 'lisaa' || a.kind === 'vahenna') && isZero(v)) {
    return { ok: false, error: 'Nollan lisääminen tai vähentäminen ei muuta yhtälöä.' }
  }
  if ((a.kind === 'kerro' || a.kind === 'jaa') && isOne(v)) {
    return { ok: false, error: 'Luvulla 1 kertominen tai jakaminen ei muuta yhtälöä.' }
  }

  const notes: string[] = []
  const before = lhsText(e.lhs)
  let lhs: Lhs
  let rhs: Frac

  if (a.kind === 'lisaa' || a.kind === 'vahenna') {
    const c = a.kind === 'lisaa' ? v : neg(v)
    lhs = addToLhs(e.lhs, c, notes)
    rhs = add(e.rhs, c)
  } else {
    const c = a.kind === 'kerro' ? v : div(ONE, v)
    const cancels: string[] = []
    lhs = mulLhs(e.lhs, c, cancels)
    rhs = mul(e.rhs, c)
    const last = e.lhs.ops[e.lhs.ops.length - 1]
    if (last && last.kind === 'add') {
      // Kerrotaan/jaetaan jokainen termi erikseen.
      const rest: Lhs = { coef: e.lhs.coef, ops: e.lhs.ops.slice(0, -1) }
      const restAfter = mulLhs(rest, c, [])
      const verb = a.kind === 'kerro' ? 'kerrotaan' : 'jaetaan'
      const restText = isCompound(rest) ? `(${lhsText(rest)})` : lhsText(rest)
      notes.push(
        `Vasemmalla ${verb} jokainen termi: ${restText} ${opSymbol(a)} = ${isSolved({ lhs: restAfter, rhs }) ? 'x' : lhsText(restAfter)} ja ${fracTextParen(last.k)} ${opSymbol(a)} = ${fracText(mul(last.k, c))}.`,
      )
    }
    notes.push(...cancels)
  }

  const next: Equation = { lhs, rhs }
  if (lhs.ops.length > MAX_OPS || tooBig(next)) {
    return { ok: false, error: 'Yhtälö muuttuisi liian monimutkaiseksi. Kokeile toista laskutoimitusta.' }
  }

  const solved = isSolved(next)
  if (cost(lhs) > cost(e.lhs) && lhs.ops.length > e.lhs.ops.length) {
    notes.unshift(`Vasemmalle tulee uusi laskutoimitus: ${lhsText(lhs)}`)
  } else notes.unshift(`Vasen puoli: ${wrap(before, e.lhs, a)} ${opSymbol(a)} = ${solved ? 'x' : lhsText(lhs)}`)
  notes.push(`Oikea puoli: ${fracText(e.rhs)} ${opSymbol(a)} = ${solved ? '?' : fracText(rhs)}`)

  const c0 = cost(e.lhs)
  const c1 = cost(lhs)
  const progress: Progress = c1 < c0 ? 'closer' : c1 === c0 ? 'same' : 'farther'
  return { ok: true, eq: next, notes, progress, solved }
}

function wrap(text: string, lhs: Lhs, a: Action) {
  const needs = (a.kind === 'kerro' || a.kind === 'jaa') && lhs.ops[lhs.ops.length - 1]?.kind === 'add'
  return needs ? `(${text})` : text
}

// ---------- vihjeet ----------

export interface Hint {
  text: string
  action: Action
}

export function hint(e: Equation): Hint {
  const { coef, ops } = e.lhs
  const last = ops[ops.length - 1]
  if (last && last.kind === 'add') {
    const k = last.k
    const isAdd = k.n > 0
    const action: Action = { kind: isAdd ? 'vahenna' : 'lisaa', value: abs(k) }
    const what = isAdd ? 'lisäyksen' : 'vähennyksen'
    const num = `${isAdd ? '+' : MINUS}${fracText(abs(k))}`
    if (ops.length === 1 && coef.d !== 1) {
      return {
        action,
        text: `Luku ${num} on murtoluvun vieressä, ei murtoviivan yläpuolella. Millä laskutoimituksella kumoat ${what}?`,
      }
    }
    return { action, text: `Viimeisenä vasemmalla tehdään ${num}. Millä laskutoimituksella kumoat ${what}?` }
  }
  if (last && last.kind === 'mul') {
    const inner = lhsText({ coef, ops: ops.slice(0, -1) })
    if (last.k.d !== 1) {
      return {
        action: { kind: 'kerro', value: frac(last.k.d) },
        text: `Tässä koko osoittaja ${inner} jaetaan luvulla ${last.k.d}. Millä laskutoimituksella kumoat jakamisen?`,
      }
    }
    return {
      action: { kind: 'jaa', value: frac(last.k.n) },
      text: `Koko lauseke ${inner} kerrotaan luvulla ${fracText(last.k)}. Millä laskutoimituksella kumoat kertomisen?`,
    }
  }
  // vain termi coef · x jäljellä
  if (coef.d !== 1) {
    const a = coef.n
    return {
      action: { kind: 'kerro', value: frac(coef.d) },
      text:
        Math.abs(a) === 1
          ? `${termText(coef)}: x jaetaan luvulla ${coef.d}. Millä laskutoimituksella kumoat jakamisen?`
          : `${termText(coef)}: x kerrotaan luvulla ${a < 0 ? MINUS + Math.abs(a) : a} ja jaetaan luvulla ${coef.d}. Kumoa ensin jakaminen. Millä laskutoimituksella?`,
    }
  }
  if (coef.n === -1) {
    return {
      action: { kind: 'jaa', value: frac(-1) },
      text: `${MINUS}x tarkoittaa ${MINUS}1 · x. Millä luvulla jakamalla saat pelkän x:n?`,
    }
  }
  return {
    action: { kind: 'jaa', value: coef },
    text: `${termText(coef)} tarkoittaa ${fracText(coef)} · x. Millä laskutoimituksella kumoat kertomisen?`,
  }
}

// ---------- koko ratkaisu ----------

export interface SolutionStep {
  action: Action
  eq: Equation
  notes: string[]
}

export function solve(e: Equation): SolutionStep[] {
  const steps: SolutionStep[] = []
  let cur = e
  for (let i = 0; i < 12 && !isSolved(cur); i++) {
    const h = hint(cur)
    const r = applyAction(cur, h.action)
    if (!r.ok) break
    steps.push({ action: h.action, eq: r.eq, notes: r.notes })
    cur = r.eq
  }
  return steps
}

// ---------- lopullinen vastaus ----------

export type AnswerCheck = 'invalid' | 'correct' | 'approx' | 'wrong'

function terminates(f: Frac) {
  let d = f.d
  while (d % 2 === 0) d /= 2
  while (d % 5 === 0) d /= 5
  return d === 1
}

export function checkAnswer(input: string, answer: Frac): AnswerCheck {
  const v = parseNumber(input)
  if (!v) return 'invalid'
  if (eq(v, answer)) return 'correct'
  // Päättymätön desimaaliluku (esim. 1/3 ≈ 0,33): hyväksytään kahden desimaalin tarkkuudella.
  const decimals = /[.,](\d+)/.exec(input)?.[1]?.length ?? 0
  if (!terminates(answer) && decimals >= 2 && Math.abs(v.n / v.d - answer.n / answer.d) < 0.006) {
    return 'approx'
  }
  return 'wrong'
}

/** Luo yhtälön osista. */
export function makeEq(coef: Frac, ops: Op[], rhs: Frac): Equation {
  return { lhs: { coef, ops }, rhs }
}
