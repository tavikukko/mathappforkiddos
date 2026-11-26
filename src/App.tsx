import { useEffect, useState } from 'react'
import Ohje from './pages/Ohje'
import Harjoittelu from './pages/Harjoittelu'

type View = 'koti' | 'ohje' | 'harjoittelu'

// Sivu tallennetaan osoitteen #-osaan, jotta selaimen takaisin-nappi toimii
// myös GitHub Pagesissa ilman palvelinasetuksia.
const readView = (): View => {
  const h = window.location.hash.slice(1)
  return h === 'ohje' || h === 'harjoittelu' ? h : 'koti'
}

export default function App() {
  const [view, setView] = useState<View>(readView)

  useEffect(() => {
    const on = () => setView(readView())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  const go = (v: View) => {
    window.location.hash = v === 'koti' ? '' : v
    setView(v)
    window.scrollTo({ top: 0 })
  }

  return (
    <div className="app">
      <header className="top">
        {view !== 'koti' ? (
          <button className="btn btn-ghost back" onClick={() => go('koti')}>
            ← Etusivu
          </button>
        ) : (
          <span />
        )}
        <span className="top-title">
          {view === 'ohje' ? 'Ohje' : view === 'harjoittelu' ? 'Harjoittelu' : ''}
        </span>
        {view === 'harjoittelu' ? (
          <button className="btn btn-ghost" onClick={() => go('ohje')}>
            Ohje
          </button>
        ) : (
          <span />
        )}
      </header>

      <main>
        {view === 'koti' && (
          <div className="home">
            <h1>Yhtälöt, joissa on murtoluku</h1>
            <div className="home-eq" aria-hidden>
              <span className="frac">
                <span className="frac-n">
                  2<i className="x">x</i> − 3
                </span>
                <span className="frac-d">4</span>
              </span>
              <span className="op">=</span>
              <span className="neg">−</span>1
            </div>
            <button className="btn btn-primary btn-wide" onClick={() => go('ohje')}>
              Katso ohje
            </button>
            <button className="btn btn-wide" onClick={() => go('harjoittelu')}>
              Aloita harjoittelu
            </button>
          </div>
        )}
        {view === 'ohje' && <Ohje onStart={() => go('harjoittelu')} />}
        {view === 'harjoittelu' && <Harjoittelu />}
      </main>
    </div>
  )
}
