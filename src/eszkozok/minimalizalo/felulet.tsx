import { useMemo, useState } from 'react'
import type { Automaton } from '../../types'
import {
  dfaMinimalizalasa,
  minimalizalasLepesei,
  mintaDfa,
  type DFA,
  type MinimalizalasLepes,
  type MinimalizaltDFA,
} from './logika'
import { DfaAbra } from '../../komponensek/DfaAbra'
import { LepcsozetesNezet } from '../../komponensek/LepcsozetesNezet'
import { AtmenetiTabla } from '../../komponensek/AtmenetiTabla'
import { DOT_FIX_FEJLEC } from '../megosztott/dotAutomata'
import { dfaDotTorzsMinimalizalohoz, dfaDotParseolasMinimalizalohoz } from './beolvasas'
import { MinimalizalasiLepesekTabla } from './lepesek'

// Ez a segédfüggvény a magyar kulcsnevű DFA-t
// átalakítja a kirajzoló komponens által használt közös formára.
const kirajzolasiFormatum = (dfa: DFA | MinimalizaltDFA): Automaton => {
  return {
    states: dfa.allapotok,
    alphabet: dfa.abc,
    startState: dfa.kezdoAllapot,
    acceptingStates: dfa.elfogadoAllapotok,
    transitions: dfa.atmenetek,
  }
}

// Ez a második eszköz: DFA minimalizáló.
export function MinimalizaloEszkoz() {
  const [dotTorzsInput, setDotTorzsInput] = useState<string>(dfaDotTorzsMinimalizalohoz(kirajzolasiFormatum(mintaDfa())))
  const [eredetiDfa, setEredetiDfa] = useState<DFA>(mintaDfa())
  const [minimalizaltDfa, setMinimalizaltDfa] = useState<MinimalizaltDFA>(() => dfaMinimalizalasa(mintaDfa()))
  const [lepesek, setLepesek] = useState<MinimalizalasLepes[]>(() => minimalizalasLepesei(mintaDfa()))
  const [hibaUzenet, setHibaUzenet] = useState('')

  const eredetiKirajzolas = useMemo(() => kirajzolasiFormatum(eredetiDfa), [eredetiDfa])
  const minimalizaltKirajzolas = useMemo(() => kirajzolasiFormatum(minimalizaltDfa), [minimalizaltDfa])

  const minimalizalasInditasa = () => {
    try {
      const dfa = dfaDotParseolasMinimalizalohoz(dotTorzsInput)
      const minimalizalt = dfaMinimalizalasa(dfa)
      const ujLepesek = minimalizalasLepesei(dfa)

      setEredetiDfa(dfa)
      setMinimalizaltDfa(minimalizalt)
      setLepesek(ujLepesek)
      setHibaUzenet('')
    } catch (error) {
      const hibaSzoveg = error instanceof Error ? error.message : 'Ismeretlen hiba történt.'
      setHibaUzenet(hibaSzoveg)
    }
  }

  const megtakaritottAllapotok = eredetiDfa.allapotok.length - minimalizaltDfa.allapotok.length

  return (
    <LepcsozetesNezet className="eszkoz-nezet" ariaLabel="DFA minimalizáló">
      <h1>DFA minimalizáló</h1>
      <p className="eszkoz-bevezeto">
        Add meg a DFA-t Graphviz DOT törzsként, majd kattints a <strong>Minimalizálás</strong> gombra.
      </p>

      <div className="editor-card">
        <label htmlFor="dfa-dot" className="editor-label">
          Bemeneti DFA (DOT törzs)
        </label>
        <pre className="dot-fixed-box" aria-label="Fix DOT fejléc">
          {DOT_FIX_FEJLEC}
        </pre>
        <textarea
          id="dfa-dot"
          className="json-editor"
          value={dotTorzsInput}
          onChange={(event) => setDotTorzsInput(event.target.value)}
          spellCheck={false}
        />
        <pre className="dot-fixed-box" aria-label="Fix DOT lezárás">
          {'}'}
        </pre>

        <div className="actions-row">
          <button type="button" className="gomb" onClick={minimalizalasInditasa}>
            Minimalizálás
          </button>
          <button
            type="button"
            className="gomb"
            onClick={() => {
              setDotTorzsInput(dfaDotTorzsMinimalizalohoz(kirajzolasiFormatum(mintaDfa())))
            }}
          >
            Minta betöltése
          </button>
        </div>
      </div>

      {hibaUzenet ? <p className="hiba-doboz">{hibaUzenet}</p> : null}

      <div className="stats-grid">
        <div className="stat-kartya">
          <p>Eredeti állapotok</p>
          <strong>{eredetiDfa.allapotok.length}</strong>
        </div>
        <div className="stat-kartya">
          <p>Minimalizált állapotok</p>
          <strong>{minimalizaltDfa.allapotok.length}</strong>
        </div>
        <div className="stat-kartya">
          <p>Megtakarítás</p>
          <strong>{megtakaritottAllapotok}</strong>
        </div>
        <div className="stat-kartya">
          <p>Új kezdőállapot</p>
          <strong>{minimalizaltDfa.kezdoAllapot}</strong>
        </div>
      </div>

      <div className="dual-grid">
        <section className="subeszkoz-kartya">
          <h2>Eredeti automata</h2>
          <DfaAbra automaton={eredetiKirajzolas} />
          <AtmenetiTabla automaton={eredetiKirajzolas} />
        </section>

        <section className="subeszkoz-kartya">
          <h2>Minimalizált automata</h2>
          <DfaAbra automaton={minimalizaltKirajzolas} />
          <AtmenetiTabla automaton={minimalizaltKirajzolas} />

          <div className="groups-card">
            <h3>Állapotcsoportok</h3>
            {Object.entries(minimalizaltDfa.allapotCsoportok).map(([ujAllapot, regiAllapotok]) => (
              <p key={ujAllapot}>
                <strong>{ujAllapot}</strong> = {'{'} {regiAllapotok.join(', ')} {'}'}
              </p>
            ))}
          </div>
        </section>
      </div>

      <MinimalizalasiLepesekTabla lepesek={lepesek} abc={eredetiDfa.abc} />
    </LepcsozetesNezet>
  )
}
