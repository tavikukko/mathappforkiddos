import type { ReactNode } from 'react'
import { type Frac, abs } from '../math/frac'
import type { Equation, Lhs } from '../math/equation'

const MINUS = '−'

/** Murtoluku oikealla murtoviivalla. */
export function F({ n, d }: { n: ReactNode; d: ReactNode }) {
  return (
    <span className="frac" role="math">
      <span className="frac-n">{n}</span>
      <span className="frac-d">{d}</span>
    </span>
  )
}

export const X = () => <i className="x">x</i>

/** Korostus (esim. miinus kolme). */
export const Hl = ({ children }: { children: ReactNode }) => <mark className="hl">{children}</mark>

export function Num({ f }: { f: Frac }) {
  const a = abs(f)
  const body = a.d === 1 ? a.n : <F n={a.n} d={a.d} />
  return (
    <>
      {f.n < 0 && <span className="neg">{MINUS}</span>}
      {body}
    </>
  )
}

function Term({ coef }: { coef: Frac }) {
  const a = Math.abs(coef.n)
  const top = (
    <>
      {a !== 1 && a}
      <X />
    </>
  )
  return (
    <>
      {coef.n < 0 && <span className="neg">{MINUS}</span>}
      {coef.d === 1 ? top : <F n={top} d={coef.d} />}
    </>
  )
}

export function LhsView({ lhs }: { lhs: Lhs }) {
  let node: ReactNode = <Term coef={lhs.coef} />
  lhs.ops.forEach((op, i) => {
    const prev = node
    if (op.kind === 'add') {
      node = (
        <>
          {prev}
          <span className="op">{op.k.n < 0 ? MINUS : '+'}</span>
          <Num f={abs(op.k)} />
        </>
      )
    } else {
      const p = Math.abs(op.k.n)
      const q = op.k.d
      const compound = i > 0
      const inner = p !== 1 || (q === 1 && compound) ? <>{p !== 1 && p}({prev})</> : prev
      node = (
        <>
          {op.k.n < 0 && <span className="neg">{MINUS}</span>}
          {q === 1 ? inner : <F n={inner} d={q} />}
        </>
      )
    }
  })
  return <>{node}</>
}

export function EqView({ eq, hideRhs, size = 'big' }: { eq: Equation; hideRhs?: boolean; size?: 'big' | 'small' }) {
  return (
    <div className={`eq eq-${size}`}>
      <LhsView lhs={eq.lhs} />
      <span className="op eqsign">=</span>
      {hideRhs ? <span className="unknown">?</span> : <Num f={eq.rhs} />}
    </div>
  )
}

/** Käsin kirjoitettu yhtälö ohjesivulle. */
export function Eq({ children, size = 'big' }: { children: ReactNode; size?: 'big' | 'small' }) {
  return <div className={`eq eq-${size}`}>{children}</div>
}

export const Op = ({ children }: { children: ReactNode }) => <span className="op">{children}</span>
