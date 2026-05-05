import { useMemo, useState } from 'react'
import type { Automaton } from '../../types'
import {
  dfaKomplementer,
  dfaKonkatenacio,
  dfaMetszet,
  dfaUnio,
  mintaDfaEgy,
  mintaDfaKetto,
  type MuveletTipus,
} from './logika'
import { nfaElLista } from '../epsilon-mentesites/logika'
import { DOT_FIX_FEJLEC } from '../megosztott/dotAutomata'
import { dfaDotTorzsNyelviMuveletekhez, dfaDotParseolasNyelviMuveletekhez } from './beolvasas'
import { DfaAbra } from '../../komponensek/DfaAbra'
import { NfaAbra } from '../../komponensek/NfaAbra'
import { NfaAtmenetiTabla } from '../../komponensek/NfaAtmenetiTabla'
import { LepcsozetesNezet } from '../../komponensek/LepcsozetesNezet'
import { AtmenetiTabla } from '../../komponensek/AtmenetiTabla'

// Ez a komponens kezeli a nyelvi műveletek eszközt:
// unió, metszet, komplementer, konkatenáció.
export function NyelviMuveletekEszkoz() {
  const [muvelet, setMuvelet] = useState<MuveletTipus>('union')
  const [elsoDotTorzs, setElsoDotTorzs] = useState<string>(dfaDotTorzsNyelviMuveletekhez(mintaDfaEgy()))
  const [masodikDotTorzs, setMasodikDotTorzs] = useState<string>(dfaDotTorzsNyelviMuveletekhez(mintaDfaKetto()))

  const [elsoDfa, setElsoDfa] = useState<Automaton>(mintaDfaEgy())
  const [masodikDfa, setMasodikDfa] = useState<Automaton>(mintaDfaKetto())

  const [eredmenyDfa, setEredmenyDfa] = useState<Automaton>(() => dfaUnio(mintaDfaEgy(), mintaDfaKetto()))
  const [eredmenyNfa, setEredmenyNfa] = useState(() => dfaKonkatenacio(mintaDfaEgy(), mintaDfaKetto()))
  const [hiba, setHiba] = useState('')

  const gombSzoveg = useMemo(() => {
    if (muvelet === 'union') {
      return 'Unió számítása'
    }

    if (muvelet === 'intersection') {
      return 'Metszet számítása'
    }

    if (muvelet === 'complement') {
      return 'Komplementer számítása'
    }

    return 'Konkatenáció számítása'
  }, [muvelet])

  const eredmenyCim = useMemo(() => {
    if (muvelet === 'union') {
      return 'Uniózott automata'
    }

    if (muvelet === 'intersection') {
      return 'Metszet automata'
    }

    if (muvelet === 'complement') {
      return 'Komplementer automata'
    }

    return 'Konkatenált ε-NFA'
  }, [muvelet])

  const szamitas = () => {
    try {
      const dfaA = dfaDotParseolasNyelviMuveletekhez(elsoDotTorzs)
      const dfaB = dfaDotParseolasNyelviMuveletekhez(masodikDotTorzs)

      setElsoDfa(dfaA)
      setMasodikDfa(dfaB)

      if (muvelet === 'union') {
        setEredmenyDfa(dfaUnio(dfaA, dfaB))
      } else if (muvelet === 'intersection') {
        setEredmenyDfa(dfaMetszet(dfaA, dfaB))
      } else if (muvelet === 'complement') {
        setEredmenyDfa(dfaKomplementer(dfaA))
      } else {
        setEredmenyNfa(dfaKonkatenacio(dfaA, dfaB))
      }

      setHiba('')
    } catch (error) {
      const uzenet = error instanceof Error ? error.message : 'Ismeretlen hiba történt.'
      setHiba(uzenet)
    }
  }

  const mintaBetoltese = () => {
    setElsoDotTorzs(dfaDotTorzsNyelviMuveletekhez(mintaDfaEgy()))
    setMasodikDotTorzs(dfaDotTorzsNyelviMuveletekhez(mintaDfaKetto()))
  }

  const eredmenyElek = useMemo(() => nfaElLista(eredmenyNfa, { epsilonMegjelenitese: true }), [eredmenyNfa])

  return (
    <LepcsozetesNezet className="eszkoz-nezet" ariaLabel="Nyelvi műveletek automata szinten">
      <h1>Nyelvi műveletek automata szinten</h1>
      <p className="eszkoz-bevezeto">
        Válassz műveletet, add meg az első és második DFA-t Graphviz DOT törzsként, majd kattints a számítás
        gombra.
      </p>

      <div className="editor-card">
        <label className="editor-label" htmlFor="language-op-select">
          Művelet
        </label>
        <select
          id="language-op-select"
          className="select-input"
          value={muvelet}
          onChange={(event) => setMuvelet(event.target.value as MuveletTipus)}
        >
          <option value="union">Unió</option>
          <option value="intersection">Metszet</option>
          <option value="complement">Komplementer (az első automatán)</option>
          <option value="concatenation">Konkatenáció</option>
        </select>
      </div>

      <div className="dual-grid">
        <section className="editor-card">
          <label htmlFor="dfa-a-dot" className="editor-label">
            Első automata (DOT törzs)
          </label>
          <pre className="dot-fixed-box" aria-label="Fix DOT fejléc">
            {DOT_FIX_FEJLEC}
          </pre>
          <textarea
            id="dfa-a-dot"
            className="json-editor"
            value={elsoDotTorzs}
            onChange={(event) => setElsoDotTorzs(event.target.value)}
            spellCheck={false}
          />
          <pre className="dot-fixed-box" aria-label="Fix DOT lezárás">
            {'}'}
          </pre>
        </section>

        <section className="editor-card">
          <label htmlFor="dfa-b-dot" className="editor-label">
            Második automata (DOT törzs)
          </label>
          <pre className="dot-fixed-box" aria-label="Fix DOT fejléc">
            {DOT_FIX_FEJLEC}
          </pre>
          <textarea
            id="dfa-b-dot"
            className="json-editor"
            value={masodikDotTorzs}
            onChange={(event) => setMasodikDotTorzs(event.target.value)}
            spellCheck={false}
          />
          <pre className="dot-fixed-box" aria-label="Fix DOT lezárás">
            {'}'}
          </pre>
        </section>
      </div>

      <div className="actions-row gomb-card">
        <button type="button" className="gomb" onClick={szamitas}>
          {gombSzoveg}
        </button>
        <button type="button" className="gomb" onClick={mintaBetoltese}>
          Minta betöltése
        </button>
      </div>

      {hiba ? <p className="hiba-doboz">{hiba}</p> : null}

      {(muvelet === 'union' || muvelet === 'intersection') && !hiba ? (
        <div className="triple-grid">
          <section className="subeszkoz-kartya">
            <h2>Első automata</h2>
            <DfaAbra automaton={elsoDfa} />
            <AtmenetiTabla automaton={elsoDfa} />
          </section>

          <section className="subeszkoz-kartya">
            <h2>Második automata</h2>
            <DfaAbra automaton={masodikDfa} />
            <AtmenetiTabla automaton={masodikDfa} />
          </section>

          <section className="subeszkoz-kartya">
            <h2>{eredmenyCim}</h2>
            <DfaAbra automaton={eredmenyDfa} />
            <AtmenetiTabla automaton={eredmenyDfa} />
          </section>
        </div>
      ) : null}

      {muvelet === 'complement' && !hiba ? (
        <div className="dual-grid">
          <section className="subeszkoz-kartya">
            <h2>Első automata</h2>
            <DfaAbra automaton={elsoDfa} />
            <AtmenetiTabla automaton={elsoDfa} />
          </section>

          <section className="subeszkoz-kartya">
            <h2>{eredmenyCim}</h2>
            <DfaAbra automaton={eredmenyDfa} />
            <AtmenetiTabla automaton={eredmenyDfa} />
          </section>
        </div>
      ) : null}

      {muvelet === 'concatenation' && !hiba ? (
        <div className="triple-grid">
          <section className="subeszkoz-kartya">
            <h2>Első automata</h2>
            <DfaAbra automaton={elsoDfa} />
            <AtmenetiTabla automaton={elsoDfa} />
          </section>

          <section className="subeszkoz-kartya">
            <h2>Második automata</h2>
            <DfaAbra automaton={masodikDfa} />
            <AtmenetiTabla automaton={masodikDfa} />
          </section>

          <section className="subeszkoz-kartya">
            <h2>{eredmenyCim}</h2>
            <NfaAbra
              allapotok={eredmenyNfa.allapotok}
              kezdoAllapot={eredmenyNfa.kezdoAllapot}
              elfogadoAllapotok={eredmenyNfa.elfogadoAllapotok}
              elek={eredmenyElek}
              ariaLabel="Konkatenált epsilon NFA"
            />
            <NfaAtmenetiTabla automata={eredmenyNfa} epsilonOszlop={true} cim="Konkatenáció átmeneti tábla" />
          </section>
        </div>
      ) : null}
    </LepcsozetesNezet>
  )
}
