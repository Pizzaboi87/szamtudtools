import { useMemo, useState } from 'react'
import { DfaAbra } from '../../komponensek/DfaAbra'
import { LepcsozetesNezet } from '../../komponensek/LepcsozetesNezet'
import { AtmenetiTabla } from '../../komponensek/AtmenetiTabla'
import { oszthatosagiParameterekParseolasa } from './beolvasas'
import { oszthatosagiDfaEpitese, szoKiertekelese } from './logika'

type AppliedConfig = {
  n: number
  m: number
}

// Az oszthatósági DFA eszköz fő komponense.
//
// Nagyon röviden:
// 1) Kezeli az űrlapmezőket (n, m, tesztszó).
// 2) Kezeli az "alkalmazott" (jóváhagyott) paramétereket.
// 3) Ezekből felépíti az automatát.
// 4) Megjeleníti a statisztikát, az ábrát és az átmeneti táblát.
export function OszthatosagEszkoz() {
  // Ezek a mezők azt tárolják, amit a felhasználó éppen gépel.
  const [nInput, setNInput] = useState('3')
  const [mInput, setMInput] = useState('10')
  const [wordInput, setWordInput] = useState('102')

  // Ide kerül az utolsó validációs hibaüzenet (ha van).
  const [error, setError] = useState('')

  // Ez a ténylegesen alkalmazott konfiguráció.
  // Csak gombnyomás után frissül, ezért nem omlik össze gépelés közben.
  const [applied, setApplied] = useState<AppliedConfig>({ n: 3, m: 10 })

  // Ebből lesz maga a DFA.
  //
  // A useMemo azért kell, hogy ne építsük újra feleslegesen:
  // csak akkor számoljuk újra, ha az alkalmazott (n, m) változott.
  const automaton = useMemo(() => oszthatosagiDfaEpitese(applied.n, applied.m), [applied])

  // Ez számolja ki, hogy a tesztszó elfogadott-e.
  //
  // Fontos: itt is az alkalmazott (n, m) paramétereket használjuk,
  // nem a gépelés közbeni nyers mezőértékeket.
  const wordResult = useMemo(() => {
    return szoKiertekelese(wordInput, applied.n, applied.m)
  }, [wordInput, applied])

  // Ezt hívja az "Újrarajzolás" gomb.
  //
  // Lépések:
  // 1) Validáljuk a mezőket.
  // 2) Ha hiba van, kiírjuk és megállunk.
  // 3) Ha jó, eltároljuk az új alkalmazott paramétereket.
  const applyParameters = () => {
    const validation = oszthatosagiParameterekParseolasa(nInput, mInput)

    // Ha hibásak a mezők, itt megállunk, és csak a hibaüzenetet frissítjük.
    if ('error' in validation) {
      setError(validation.error)
      return
    }

    // Ha minden rendben, frissítjük az alkalmazott paramétereket,
    // és töröljük a régi hibaüzenetet.
    setApplied({ n: validation.n, m: validation.m })
    setError('')
  }

  return (
    <LepcsozetesNezet className="eszkoz-nezet" ariaLabel="n-nel oszthatóság DFA-generátor">
      <h1>n-nel oszthatóság DFA-generátor</h1>
      <p className="eszkoz-bevezeto">
        Az állapotok maradékosztályok: <code>q0..q(n-1)</code>. Átmenet: <code>(r*m + d) mod n</code>.
      </p>

      <div className="editor-card">
        <h2>Paraméterek</h2>
        <div className="input-row">
          <label>
            Osztó (n)
            <input value={nInput} onChange={(event) => setNInput(event.target.value)} inputMode="numeric" />
          </label>
          <label>
            Számrendszer alap (m)
            <input value={mInput} onChange={(event) => setMInput(event.target.value)} inputMode="numeric" />
          </label>
          <label>
            Tesztszó
            <input value={wordInput} onChange={(event) => setWordInput(event.target.value)} />
          </label>
        </div>

        <div className="actions-row">
          <button type="button" className="gomb" onClick={applyParameters}>
            Újrarajzolás
          </button>
          <p className="applied-note">
            Aktív beállítás: n={applied.n}, m={applied.m}
          </p>
        </div>
      </div>

      
      {error ? <p className="hiba-doboz">{error}</p> : null}

      <div className="stats-grid">
        <div className="stat-kartya">
          <p>Állapotok száma</p>
          <strong>{automaton.states.length}</strong>
        </div>
        <div className="stat-kartya">
          <p>Ábécé méret</p>
          <strong>{automaton.alphabet.length}</strong>
        </div>
        <div className="stat-kartya">
          <p>Kezdő/elfogadó állapot</p>
          <strong>q0</strong>
        </div>
        <div className="stat-kartya">
          <p>Teszt eredmény</p>
          <strong>
            
            {wordResult.error
              ? wordResult.error
              : wordResult.accepted
                ? `Elfogadja (maradék = ${wordResult.remainder})`
                : `Elutasítja (maradék = ${wordResult.remainder ?? '?'})`}
          </strong>
        </div>
      </div>

      <DfaAbra automaton={automaton} />
      <AtmenetiTabla automaton={automaton} />
    </LepcsozetesNezet>
  )
}
