import type { Automaton } from '../types'

// Egyszerű táblázatos nézet az automata átmeneteihez.
//
// Sorok: forrásállapotok.
// Oszlopok: bemeneti jelek.
// Cellák: célállapotok.
export function AtmenetiTabla({ automaton }: { automaton: Automaton }) {
  return (
    <div className="tabla-doboz">
      <h2>Átmeneti tábla</h2>
      <table>
        <thead>
          <tr>
            <th>állapot</th>
            
            {automaton.alphabet.map((symbol) => (
              <th key={symbol}>{symbol}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          
          {automaton.states.map((state) => (
            <tr key={state}>
              <th>{state}</th>
              
              {automaton.alphabet.map((symbol) => (
                <td key={`${state}-${symbol}`}>{automaton.transitions[state][symbol]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
