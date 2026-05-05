import { useMemo, useState } from 'react'
import {
  epsilonAtmenetekSzama,
  epsilonMentesites,
  epsilonZarasok,
  enfaEllenorzese,
  enfaNormalizalasa,
  mintaENfa,
  nfaElLista,
  type ENFA,
  type EpsilonMentesNFA,
} from './logika'
import { dotTorzsbolENfa, enfaBolDotTorzs } from './beolvasas'
import { DOT_FIX_FEJLEC } from '../megosztott/dotAutomata'
import { NfaAbra } from '../../komponensek/NfaAbra'
import { LepcsozetesNezet } from '../../komponensek/LepcsozetesNezet'
import { NfaAtmenetiTabla } from '../../komponensek/NfaAtmenetiTabla'

// Ez a segédfüggvény parse-olja a DOT törzset,
// majd ε-NFA-ként ellenőrzi.
const dotbolENfa = (dotTorzs: string): ENFA => {
  const nyers = dotTorzsbolENfa(dotTorzs)
  const normalizalt = enfaNormalizalasa(nyers)
  enfaEllenorzese(normalizalt)
  return normalizalt
}

// Ez az eszköz ε-mentesítést végez.
//
// 1) DOT törzsből beolvas egy ε-NFA-t.
// 2) Kiszámolja az ε-zárásokat.
// 3) Előállítja az ε-mentes NFA-t.
// 4) Megjeleníti mindkét automatát.
export function EpsilonMentesitesEszkoz() {
  const [dotTorzsInput, setDotTorzsInput] = useState<string>(enfaBolDotTorzs(mintaENfa()))
  const [eredetiNfa, setEredetiNfa] = useState<ENFA>(mintaENfa())
  const [epsilonMentesNfa, setEpsilonMentesNfa] = useState<EpsilonMentesNFA>(() => epsilonMentesites(mintaENfa()))
  const [zarasTabla, setZarasTabla] = useState<Record<string, string[]>>(() => epsilonZarasok(mintaENfa()))
  const [hibaUzenet, setHibaUzenet] = useState('')

  const eredetiElek = useMemo(() => nfaElLista(eredetiNfa, { epsilonMegjelenitese: true }), [eredetiNfa])
  const epsilonMentesElek = useMemo(() => nfaElLista(epsilonMentesNfa, { epsilonMegjelenitese: false }), [epsilonMentesNfa])

  // Ez a gombkezelő végzi az újraszámolást.
  const mentesitesInditasa = () => {
    try {
      const nfa = dotbolENfa(dotTorzsInput)
      const zarasok = epsilonZarasok(nfa)
      const ujNfa = epsilonMentesites(nfa)

      setEredetiNfa(nfa)
      setZarasTabla(zarasok)
      setEpsilonMentesNfa(ujNfa)
      setHibaUzenet('')
    } catch (error) {
      const hibaSzoveg = error instanceof Error ? error.message : 'Ismeretlen hiba történt.'
      setHibaUzenet(hibaSzoveg)
    }
  }

  const eredetiEpsilonDarab = epsilonAtmenetekSzama(eredetiNfa)

  return (
    <LepcsozetesNezet className="eszkoz-nezet" ariaLabel="ε-mentesítés NFA-hoz">
      <h1>ε-mentesítés NFA-hoz</h1>
      <p className="eszkoz-bevezeto">
        Add meg az ε-NFA-t Graphviz DOT törzsként, majd kattints az <strong>ε-mentesítés</strong> gombra.
      </p>

      <div className="editor-card">
        <label htmlFor="enfa-dot" className="editor-label">
          Bemeneti ε-NFA (DOT törzs)
        </label>
        <pre className="dot-fixed-box" aria-label="Fix DOT fejléc">
          {DOT_FIX_FEJLEC}
        </pre>
        <textarea
          id="enfa-dot"
          className="json-editor"
          value={dotTorzsInput}
          onChange={(event) => setDotTorzsInput(event.target.value)}
          spellCheck={false}
        />
        <pre className="dot-fixed-box" aria-label="Fix DOT lezárás">
          {'}'}
        </pre>

        <div className="actions-row">
          <button type="button" className="gomb" onClick={mentesitesInditasa}>
            ε-mentesítés
          </button>
          <button
            type="button"
            className="gomb"
            onClick={() => {
              setDotTorzsInput(enfaBolDotTorzs(mintaENfa()))
            }}
          >
            Minta betöltése
          </button>
        </div>
      </div>

      {hibaUzenet ? <p className="hiba-doboz">{hibaUzenet}</p> : null}

      <div className="stats-grid">
        <div className="stat-kartya">
          <p>Állapotok száma</p>
          <strong>{eredetiNfa.allapotok.length}</strong>
        </div>
        <div className="stat-kartya">
          <p>Bemeneti ábécé méret</p>
          <strong>{eredetiNfa.abc.length}</strong>
        </div>
        <div className="stat-kartya">
          <p>Eredeti ε-átmenetek</p>
          <strong>{eredetiEpsilonDarab}</strong>
        </div>
        <div className="stat-kartya">
          <p>Kimeneti ε-átmenetek</p>
          <strong>0</strong>
        </div>
      </div>

      <div className="groups-card">
        <h3>ε-zárások</h3>
        {Object.entries(zarasTabla).map(([allapot, celok]) => (
          <p key={allapot}>
            <strong>ε-zárás({allapot})</strong> = {'{'} {celok.join(', ')} {'}'}
          </p>
        ))}
      </div>

      <div className="dual-grid">
        <section className="subeszkoz-kartya">
          <h2>Eredeti ε-NFA</h2>
          <NfaAbra
            allapotok={eredetiNfa.allapotok}
            kezdoAllapot={eredetiNfa.kezdoAllapot}
            elfogadoAllapotok={eredetiNfa.elfogadoAllapotok}
            elek={eredetiElek}
            ariaLabel="Eredeti epsilon NFA"
            baseOffsetY={-50}
          />
          <NfaAtmenetiTabla automata={eredetiNfa} epsilonOszlop={true} cim="Eredeti átmeneti tábla" />
        </section>

        <section className="subeszkoz-kartya">
          <h2>ε-mentes NFA</h2>
          <NfaAbra
            allapotok={epsilonMentesNfa.allapotok}
            kezdoAllapot={epsilonMentesNfa.kezdoAllapot}
            elfogadoAllapotok={epsilonMentesNfa.elfogadoAllapotok}
            elek={epsilonMentesElek}
            ariaLabel="Epsilon mentes NFA"
            baseOffsetY={-50}
          />
          <NfaAtmenetiTabla automata={epsilonMentesNfa} epsilonOszlop={false} cim="ε-mentes átmeneti tábla" />
        </section>
      </div>
    </LepcsozetesNezet>
  )
}
