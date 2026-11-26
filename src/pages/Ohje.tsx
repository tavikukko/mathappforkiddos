import type { ReactNode } from 'react'
import { Eq, F, Hl, Op, X } from '../components/MathView'

const M = '−'

function Step({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="step">
      <div className="step-label">{label}</div>
      <Eq size="small">{children}</Eq>
    </li>
  )
}

export default function Ohje({ onStart }: { onStart: () => void }) {
  return (
    <div className="page">
      <section className="rule">
        <p className="rule-title">Muistisääntö</p>
        <p className="rule-text">
          Pura laskut takaperin. Tee aina sama laskutoimitus yhtälön molemmille puolille.
        </p>
      </section>

      <section>
        <h2>Tavoite: x yksin</h2>
        <p>
          Kuvittele, että tiedät x:n arvon. Mikä laskutoimitus tehtäisiin <b>viimeisenä</b>? Kumoa se
          ensin.
        </p>
        <table className="pairs">
          <tbody>
            <tr><td>Lisäys</td><td>kumotaan</td><td><b>vähentämällä</b></td></tr>
            <tr><td>Vähennys</td><td>kumotaan</td><td><b>lisäämällä</b></td></tr>
            <tr><td>Jakaminen</td><td>kumotaan</td><td><b>kertomalla</b></td></tr>
            <tr><td>Kertominen</td><td>kumotaan</td><td><b>jakamalla</b></td></tr>
          </tbody>
        </table>
      </section>

      <section>
        <h2>Missä miinus kolme on?</h2>
        <div className="side">
          <div className="card">
            <Eq>
              <F n={<X />} d={2} />
              <Hl><Op>{M}</Op>3</Hl>
              <Op>=</Op>1
            </Eq>
            <p className="where">
              <b>−3 on murtoluvun vieressä.</b> Viimeisenä vähennetään 3, joten lisää ensin 3.
            </p>
            <ol className="steps">
              <Step label="+ 3 molemmille puolille">
                <F n={<X />} d={2} />
                <Op>=</Op>4
              </Step>
              <Step label="· 2 molemmat puolet">
                <X />
                <Op>=</Op>8
              </Step>
            </ol>
          </div>

          <div className="card">
            <Eq>
              <F
                n={
                  <>
                    2<X />
                    <Hl><Op>{M}</Op>3</Hl>
                  </>
                }
                d={4}
              />
              <Op>=</Op>
              {M}1
            </Eq>
            <p className="where">
              <b>−3 on murtoviivan yläpuolella.</b> Koko osoittaja 2x − 3 jaetaan neljällä, joten kerro
              ensin neljällä.
            </p>
            <ol className="steps">
              <Step label="· 4 molemmat puolet">
                2<X />
                <Op>{M}</Op>3<Op>=</Op>
                {M}4
              </Step>
              <Step label="+ 3 molemmille puolille">
                2<X />
                <Op>=</Op>
                {M}1
              </Step>
              <Step label=": 2 molemmat puolet">
                <X />
                <Op>=</Op>
                {M}
                <F n={1} d={2} />
                <Op>=</Op>
                {M}0,5
              </Step>
            </ol>
          </div>
        </div>
      </section>

      <section>
        <h2>Kaksi reittiä</h2>
        <Eq>
          <F n={<>3<X /></>} d={4} />
          <Op>+</Op>5<Op>=</Op>2
        </Eq>
        <p>Voit vähentää ensin 5 tai kertoa ensin neljällä. Molemmat johtavat samaan vastaukseen.</p>
        <div className="side">
          <div className="card">
            <p className="route">Reitti 1: vähennä ensin</p>
            <ol className="steps">
              <Step label="− 5 molemmilta puolilta">
                <F n={<>3<X /></>} d={4} />
                <Op>=</Op>
                {M}3
              </Step>
              <Step label="· 4 molemmat puolet">
                3<X />
                <Op>=</Op>
                {M}12
              </Step>
              <Step label=": 3 molemmat puolet">
                <X />
                <Op>=</Op>
                {M}4
              </Step>
            </ol>
          </div>
          <div className="card">
            <p className="route">Reitti 2: kerro ensin</p>
            <ol className="steps">
              <Step label="· 4 molemmat puolet">
                3<X />
                <Op>+</Op>
                <Hl>20</Hl>
                <Op>=</Op>8
              </Step>
              <li className="note">
                Myös murtoluvun vieressä oleva 5 kerrotaan neljällä: 5 · 4 = 20.
              </li>
              <Step label="− 20 molemmilta puolilta">
                3<X />
                <Op>=</Op>
                {M}12
              </Step>
              <Step label=": 3 molemmat puolet">
                <X />
                <Op>=</Op>
                {M}4
              </Step>
            </ol>
          </div>
        </div>
      </section>

      <button className="btn btn-primary btn-wide" onClick={onStart}>
        Aloita harjoittelu
      </button>
    </div>
  )
}
