import { useEffect, useRef, useState } from 'react'
import { TASOT, arvoTehtava } from '../data/tehtavat'
import { EqView, Num } from '../components/MathView'
import NumPad from '../components/NumPad'
import { fracText, parseNumber } from '../math/frac'
import {
  type Action,
  type ActionKind,
  type AnswerCheck,
  type Equation,
  type Progress,
  actionText,
  applyAction,
  checkAnswer,
  hint,
  isSolved,
  opSymbol,
  solve,
} from '../math/equation'

interface Step {
  action: Action
  eq: Equation
  notes: string[]
  progress: Progress
}

const OPS: { kind: ActionKind; sym: string; label: string }[] = [
  { kind: 'lisaa', sym: '+', label: 'Lisää' },
  { kind: 'vahenna', sym: '−', label: 'Vähennä' },
  { kind: 'kerro', sym: '·', label: 'Kerro' },
  { kind: 'jaa', sym: ':', label: 'Jaa' },
]

function stepLabel(a: Action) {
  return a.kind === 'lisaa'
    ? `${opSymbol(a)} molemmille puolille`
    : a.kind === 'vahenna'
      ? `${opSymbol(a)} molemmilta puolilta`
      : `${opSymbol(a)} molemmat puolet`
}

function lowerFirst(s: string) {
  return s.charAt(0).toLowerCase() + s.slice(1)
}

export default function Harjoittelu() {
  const [tasoIdx, setTasoIdx] = useState(0)
  const [nro, setNro] = useState(0)
  const [start, setStart] = useState<Equation>(() => arvoTehtava(TASOT[0]))
  const [history, setHistory] = useState<Step[]>([])
  const [opKind, setOpKind] = useState<ActionKind | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [hintLevel, setHintLevel] = useState(0)
  const [showSolution, setShowSolution] = useState(false)
  const [answer, setAnswer] = useState('')
  const [answerState, setAnswerState] = useState<AnswerCheck | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  const taso = TASOT[tasoIdx]
  const current = history.length ? history[history.length - 1].eq : start
  const solved = isSolved(current)
  const finished = answerState === 'correct' || answerState === 'approx' || showSolution
  const lastStep = history[history.length - 1]

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [history.length, showSolution, answerState])

  function load(t: number, n: number) {
    setTasoIdx(t)
    setNro(n)
    setStart(arvoTehtava(TASOT[t]))
    setHistory([])
    setOpKind(null)
    setValue('')
    setError(null)
    setHintLevel(0)
    setShowSolution(false)
    setAnswer('')
    setAnswerState(null)
    window.scrollTo({ top: 0 })
  }

  function doStep() {
    if (!opKind) return setError('Valitse ensin laskutoimitus.')
    const v = parseNumber(value)
    if (!v) return setError('Kirjoita luku, esimerkiksi 3, −2 tai 1/2.')
    const action: Action = { kind: opKind, value: v }
    const r = applyAction(current, action)
    if (!r.ok) return setError(r.error)
    setHistory([...history, { action, eq: r.eq, notes: r.notes, progress: r.progress }])
    setOpKind(null)
    setValue('')
    setError(null)
    setHintLevel(0)
  }

  function undo() {
    setHistory(history.slice(0, -1))
    setError(null)
    setHintLevel(0)
    setAnswerState(null)
  }

  function check() {
    setAnswerState(checkAnswer(answer, current.rhs))
  }

  const h = solved ? null : hint(current)
  const solution = showSolution && !solved ? solve(current) : []
  // Viimeinen vaihe: oppilas laskee itse oikean puolen, esim. 42 : 3.
  const prevRhs = history.length > 1 ? history[history.length - 2].eq.rhs : start.rhs
  const pending = solved && !finished && lastStep ? `${fracText(prevRhs)} ${opSymbol(lastStep.action)}` : ''

  return (
    <div className="page practice">
      <nav className="levels" aria-label="Tasot">
        {TASOT.map((t, i) => (
          <button
            key={t.id}
            className={`chip ${i === tasoIdx ? 'chip-on' : ''}`}
            onClick={() => load(i, 0)}
            aria-current={i === tasoIdx}
          >
            {t.id}
          </button>
        ))}
      </nav>
      <p className="level-title">
        {taso.otsikko} <span className="muted">· tehtävä {nro + 1}</span>
      </p>

      <ol className="history">
        <li className={history.length ? 'hist-item' : 'hist-item hist-current'}>
          <EqView eq={start} size={history.length ? 'small' : 'big'} hideRhs={false} />
        </li>
        {history.map((s, i) => {
          const isLast = i === history.length - 1
          return (
            <li key={i} className={isLast ? 'hist-item hist-current' : 'hist-item'}>
              <div className="step-label">{stepLabel(s.action)}</div>
              {isLast && pending ? (
                <div className="eq eq-big">
                  <i className="x">x</i>
                  <span className="op eqsign">=</span>
                  <Num f={prevRhs} />
                  <span className="op">{OPS.find((o) => o.kind === s.action.kind)!.sym}</span>
                  {s.action.value.n < 0 ? (
                    <>
                      (<Num f={s.action.value} />)
                    </>
                  ) : (
                    <Num f={s.action.value} />
                  )}
                </div>
              ) : (
                <EqView eq={s.eq} size={isLast ? 'big' : 'small'} />
              )}
              {isLast && !pending && (
                <ul className="notes">
                  {s.notes.map((n, j) => (
                    <li key={j}>{n}</li>
                  ))}
                </ul>
              )}
              {isLast && s.progress !== 'closer' && !solved && (
                <div className="warn">
                  <p>
                    {s.progress === 'farther'
                      ? 'Yhtälö pysyy oikeana, mutta tämä askel vei kauemmas ratkaisusta.'
                      : 'Yhtälö pysyy oikeana, mutta tämä askel ei vienyt lähemmäs ratkaisua.'}
                  </p>
                  <p>
                    Hyödyllisempi askel olisi ollut:{' '}
                    <b>{lowerFirst(actionText(hint(history[i - 1]?.eq ?? start).action))}</b>.
                  </p>
                  <button className="btn" onClick={undo}>
                    Peru tämä askel
                  </button>
                </div>
              )}
            </li>
          )
        })}
      </ol>

      {!solved && !showSolution && (
        <section className="controls">
          <p className="ask">Mitä teet molemmille puolille?</p>
          <div className="opgrid">
            {OPS.map((o) => (
              <button
                key={o.kind}
                className={`btn btn-op ${opKind === o.kind ? 'btn-op-on' : ''}`}
                aria-pressed={opKind === o.kind}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  setOpKind(o.kind)
                  setError(null)
                }}
              >
                <span className="opsym">{o.sym}</span>
                {o.label}
              </button>
            ))}
          </div>
          <NumPad
            value={value}
            onChange={(v) => {
              setValue(v)
              setError(null)
            }}
            onSubmit={doStep}
            submitLabel="Tee"
            prefix={opKind ? OPS.find((o) => o.kind === opKind)!.sym : undefined}
            label="Luku"
          />
          {error && <p className="error">{error}</p>}

          {hintLevel > 0 && h && (
            <div className="hint">
              <p>{h.text}</p>
              {hintLevel > 1 && (
                <p>
                  <b>{actionText(h.action)}.</b>
                </p>
              )}
            </div>
          )}
          <div className="row row-end">
            {history.length > 0 && (
              <button className="btn btn-ghost" onClick={undo}>
                Peru askel
              </button>
            )}
            {hintLevel < 2 && (
              <button className="btn btn-ghost" onClick={() => setHintLevel(hintLevel + 1)}>
                {hintLevel === 0 ? 'Vihje' : 'Näytä seuraava askel'}
              </button>
            )}
            <button className="btn btn-ghost" onClick={() => setShowSolution(true)}>
              Näytä koko ratkaisu
            </button>
          </div>
        </section>
      )}

      {solution.length > 0 && (
        <section className="solution">
          <h2>Koko ratkaisu</h2>
          <ol className="history">
            {solution.map((s, i) => (
              <li key={i} className="hist-item">
                <div className="step-label">{stepLabel(s.action)}</div>
                <EqView eq={s.eq} size="small" />
                <ul className="notes">
                  {s.notes.map((n, j) => (
                    <li key={j}>{n.replace('= ?', '= ' + fracText(s.eq.rhs))}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>
      )}

      {solved && !finished && (
        <section className="controls">
          <p className="ask">x on nyt yksin. Laske {pending}.</p>
          <NumPad
            value={answer}
            onChange={(v) => {
              setAnswer(v)
              setAnswerState(null)
            }}
            onSubmit={check}
            submitLabel="Tarkista"
            prefix="x ="
            label="Vastaus"
          />
          {answerState === 'invalid' && <p className="error">Kirjoita luku, esimerkiksi 8, −1/2 tai −0,5.</p>}
          {answerState === 'wrong' && (
            <p className="error">
              Ei aivan. Laske uudelleen: {pending}
            </p>
          )}
          <div className="row row-end">
            <button className="btn btn-ghost" onClick={undo}>
              Peru askel
            </button>
            <button className="btn btn-ghost" onClick={() => setShowSolution(true)}>
              Näytä vastaus
            </button>
          </div>
        </section>
      )}

      {finished && (
        <section className="done">
          {answerState === 'correct' && <p className="ok">Oikein!</p>}
          {answerState === 'approx' && <p className="ok">Likiarvo on oikein. Tarkka vastaus:</p>}
          {answerState !== 'correct' && answerState !== 'approx' && <p className="muted">Vastaus:</p>}
          <div className="eq eq-big">
            <i className="x">x</i>
            <span className="op eqsign">=</span>
            <Num f={(solution.length ? solution[solution.length - 1].eq : current).rhs} />
          </div>
          <div className="row">
            <button className="btn btn-primary" onClick={() => load(tasoIdx, nro + 1)}>
              Uusi samanmuotoinen tehtävä
            </button>
            {tasoIdx < TASOT.length - 1 && (
              <button className="btn" onClick={() => load(tasoIdx + 1, 0)}>
                Seuraava taso →
              </button>
            )}
          </div>
        </section>
      )}
      <div ref={bottomRef} />
    </div>
  )
}
