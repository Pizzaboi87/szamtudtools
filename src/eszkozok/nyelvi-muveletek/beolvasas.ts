import { dotTorzsbolDfa, dfaBolDotTorzs } from '../megosztott/dotAutomata'
import { dfaEllenorzes } from './logika'

// DOT törzs beolvasása és DFA ellenőrzése a nyelvi műveletes toolhoz.
export const dfaDotParseolasNyelviMuveletekhez = (dotTorzs: string) => {
  const dfa = dotTorzsbolDfa(dotTorzs)
  dfaEllenorzes(dfa)
  return dfa
}

// DFA export DOT törzzsé a nyelvi műveletes toolhoz.
export const dfaDotTorzsNyelviMuveletekhez = dfaBolDotTorzs
