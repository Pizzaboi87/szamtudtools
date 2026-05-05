import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import './App.css'
import type { ToolId } from './types'
import { OszthatosagEszkoz } from './eszkozok/oszthatosag/felulet'
import { EpsilonMentesitesEszkoz } from './eszkozok/epsilon-mentesites/felulet'
import { KezdolapNezet } from './eszkozok/home/felulet'
import { NyelviMuveletekEszkoz } from './eszkozok/nyelvi-muveletek/felulet'
import { MinimalizaloEszkoz } from './eszkozok/minimalizalo/felulet'

// Ez a legfelső komponens.
//
// 1) Emlékszik rá, hogy melyik oldal van nyitva.
// 2) Kirajzol egy bal oldali menüt.
// 3) A menü alapján a megfelelő tool oldalt mutatja.
function App() {
  // Itt tároljuk, hogy éppen melyik nézet az aktív.
  const [aktivEszkoz, setAktivEszkoz] = useState<ToolId>('home')

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [aktivEszkoz])

  // Ez választja ki az aktív menüponthoz tartozó nézetkomponenst.
  const aktivNezet = () => {
    if (aktivEszkoz === 'home') {
      return <KezdolapNezet eszkozMegnyitasa={setAktivEszkoz} />
    }

    if (aktivEszkoz === 'divisibility') {
      return <OszthatosagEszkoz />
    }

    if (aktivEszkoz === 'minimizer') {
      return <MinimalizaloEszkoz />
    }

    if (aktivEszkoz === 'epsilon-elimination') {
      return <EpsilonMentesitesEszkoz />
    }

    return <NyelviMuveletekEszkoz />
  }

  return (
    <div className="alkalmazas-hej">
      <aside className="oldalsav">
        <p className="marka">SZÁMTUDTOOLS</p>

        <button
          type="button"
          className={aktivEszkoz === 'home' ? 'menu-gomb active' : 'menu-gomb'}
          onClick={() => setAktivEszkoz('home')}
        >
          Főoldal
        </button>

        <button
          type="button"
          className={aktivEszkoz === 'divisibility' ? 'menu-gomb active' : 'menu-gomb'}
          onClick={() => setAktivEszkoz('divisibility')}
        >
          n-nel oszthatóság DFA
        </button>

        <button
          type="button"
          className={aktivEszkoz === 'minimizer' ? 'menu-gomb active' : 'menu-gomb'}
          onClick={() => setAktivEszkoz('minimizer')}
        >
          DFA minimalizáló
        </button>

        <button
          type="button"
          className={aktivEszkoz === 'epsilon-elimination' ? 'menu-gomb active' : 'menu-gomb'}
          onClick={() => setAktivEszkoz('epsilon-elimination')}
        >
          ε-mentesítés NFA
        </button>

        <button
          type="button"
          className={aktivEszkoz === 'language-operations' ? 'menu-gomb active' : 'menu-gomb'}
          onClick={() => setAktivEszkoz('language-operations')}
        >
          Nyelvi műveletek
        </button>
      </aside>

      <main className="tartalom">
        <AnimatePresence mode="wait">
          <motion.div
            key={aktivEszkoz}
            className="tartalom-oldal"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{
              duration: 0.24,
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {aktivNezet()}
            <footer className="alkalmazas-lablec" aria-label="Készítői információ">
              <span>2026, Szegedi Tudományegyetem</span>
              <span>Készítette: Weiser Péter - KGJDBC</span>
            </footer>
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  )
}

export default App
