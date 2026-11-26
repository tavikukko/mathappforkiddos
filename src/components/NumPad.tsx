import { useEffect, useRef } from 'react'

/**
 * Oma numeronäppäimistö. Puhelimen näppäimistö ei aukea, joten mikään ei jää
 * sen alle, ja miinus sekä murtoviiva ovat aina saatavilla.
 * Tietokoneella voi kirjoittaa myös fyysisellä näppäimistöllä.
 */
export default function NumPad({
  value,
  onChange,
  onSubmit,
  submitLabel,
  prefix,
  label,
}: {
  value: string
  onChange: (v: string) => void
  onSubmit: () => void
  submitLabel: string
  prefix?: string
  label: string
}) {
  // Viimeisimmät arvot talteen, jotta näppäinkuuntelija näkee ne aina.
  const latest = useRef({ value, onChange, onSubmit })
  useEffect(() => {
    latest.current = { value, onChange, onSubmit }
  })

  const press = (k: string) => {
    const { value: v, onChange: set, onSubmit: submit } = latest.current
    if (k === 'back') return set(v.slice(0, -1))
    if (k === 'sign') return set(v.startsWith('-') ? v.slice(1) : '-' + v)
    if (k === 'ok') return submit()
    if (v.length >= 12) return
    set(v + k)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      let k: string | null = null
      if (/^[0-9]$/.test(e.key)) k = e.key
      else if (e.key === ',' || e.key === '.') k = ','
      else if (e.key === '/') k = '/'
      else if (e.key === '-' || e.key === '−') k = 'sign'
      else if (e.key === 'Backspace') k = 'back'
      else if (e.key === 'Enter' && (t?.tagName !== 'BUTTON')) k = 'ok'
      if (k) {
        e.preventDefault()
        press(k)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Hiiriklikkaus ei siirrä kohdistusta napille, jotta Enter tekee aina askeleen.
  const noFocus = (e: React.MouseEvent) => e.preventDefault()

  const shown = value.replace(/^-/, '−')

  return (
    <div className="numpad">
      <div className="display" role="textbox" aria-label={label} aria-readonly="true">
        {prefix && <span className="display-prefix">{prefix}</span>}
        <span className={shown ? 'display-value' : 'display-empty'}>{shown || 'luku'}</span>
        <span className="caret" aria-hidden />
      </div>
      <div className="keys">
        {['1', '2', '3'].map((d) => (
          <button key={d} onMouseDown={noFocus} type="button" className="key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button onMouseDown={noFocus} type="button" className="key key-fn" onClick={() => press('back')} aria-label="Poista">
          ⌫
        </button>
        {['4', '5', '6'].map((d) => (
          <button key={d} onMouseDown={noFocus} type="button" className="key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button onMouseDown={noFocus} type="button" className="key key-fn" onClick={() => press('/')} aria-label="Murtoviiva">
          /
        </button>
        {['7', '8', '9'].map((d) => (
          <button key={d} onMouseDown={noFocus} type="button" className="key" onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button onMouseDown={noFocus} type="button" className="key key-fn" onClick={() => press(',')} aria-label="Pilkku">
          ,
        </button>
        <button onMouseDown={noFocus} type="button" className="key key-fn" onClick={() => press('sign')} aria-label="Vaihda etumerkki">
          ±
        </button>
        <button onMouseDown={noFocus} type="button" className="key" onClick={() => press('0')}>
          0
        </button>
        <button onMouseDown={noFocus} type="button" className="key key-ok" onClick={() => press('ok')}>
          {submitLabel}
        </button>
      </div>
    </div>
  )
}
