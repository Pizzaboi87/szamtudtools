import type { Automaton } from '../../types'
import { dotTorzsbolDfa, dfaBolDotTorzs } from '../megosztott/dotAutomata'
import { dfaEllenorzese, type DFA } from './logika'

// DOT törzs beolvasása és DFA validálása a minimalizáló számára.
export const dfaDotParseolasMinimalizalohoz = (dotTorzs: string): DFA => {
  const automata = dotTorzsbolDfa(dotTorzs)

  const dfa: DFA = {
    allapotok: automata.states,
    abc: automata.alphabet,
    kezdoAllapot: automata.startState,
    elfogadoAllapotok: automata.acceptingStates,
    atmenetek: automata.transitions,
  }

  dfaEllenorzese(dfa)
  return dfa
}

// A minimalizáló DFA formátumát DOT törzzsé alakítja.
export const dfaDotTorzsMinimalizalohoz = (automata: Automaton): string => {
  return dfaBolDotTorzs(automata)
}
