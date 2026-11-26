import { useEffect, useRef, useState } from 'react'
import { TASOT } from '../data/tehtavat'
import { EqView, Num } from '../components/MathView'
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

function NumberInput({
  value,
  onChange,
  onEnter,
  label,
  inputRef,
}: {
  value: string
  onChange: (v: string) => void
  onEnter: () => void
  label: string
  inputRef?: React.RefObject<HTMLInputElement | null>
}) {
  const toggleSign = () => onChange(value.trim().startsWith('-') ? value.trim().slice(1) : '-' + value.trim())
  return (
    <div className="numinput">
      <input
        ref={inputRef}
        aria-label={label}
        inputMode="decimal"
        autoComplete="off"
        placeholder="luku"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
      />
      <button type="button" className="btn btn-key" onClick={toggleSign} aria-label="Vaihda etumerkki">
        ±
      </button>
      <button type="button" className="btn btn-key" onClick={() => onChange(value + '/')} aria-label="Murtoviiva">
        /
      </button>
    </div>
  )
}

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
  const [start, setStart] = useState<Equation>(() => TASOT[0].tehtavat[0])
  const [history, setHistory] = useState<Step[]>([])
  const [opKind, setOpKind] = useState<ActionKind | null>(null)
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [hintLevel, setHintLevel] = useState(0)
  const [showSolution, setShowSolution] = useState(false)
  const [answer, setAnswer] = useState('')
  const [answerState, setAnswerState] = useState<AnswerCheck | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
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
    const tt = TASOT[t]
    setTasoIdx(t)
    setNro(n)
    setStart(n < tt.tehtavat.length ? tt.tehtavat[n] : tt.uusi())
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
  const rightNote = lastStep?.notes.find((n) => n.startsWith('Oikea puoli'))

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
              <EqView eq={s.eq} size={isLast ? 'big' : 'small'} hideRhs={isSolved(s.eq) && !finished} />
              {isLast && (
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
                onClick={() => {
                  setOpKind(o.kind)
                  setError(null)
                  inputRef.current?.focus()
                }}
              >
                <span className="opsym">{o.sym}</span>
                {o.label}
              </button>
            ))}
          </div>
          <div className="row">
            <NumberInput value={value} onChange={setValue} onEnter={doStep} label="Luku" inputRef={inputRef} />
            <button className="btn btn-primary" onClick={doStep}>
              Tee
            </button>
          </div>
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
          <p className="ask">x on yksin. Laske oikea puoli ja kirjoita vastaus.</p>
          <div className="row">
            <span className="answer-x">x =</span>
            <NumberInput value={answer} onChange={setAnswer} onEnter={check} label="Vastaus" />
            <button className="btn btn-primary" onClick={check}>
              Tarkista
            </button>
          </div>
          {answerState === 'invalid' && <p className="error">Kirjoita luku, esimerkiksi 8, −1/2 tai −0,5.</p>}
          {answerState === 'wrong' && (
            <p className="error">
              Ei aivan. Tarkista lasku: {rightNote?.replace('Oikea puoli: ', '')}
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
