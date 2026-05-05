import type { ENFA, EpsilonMentesNFA } from '../eszkozok/epsilon-mentesites/logika'

const EPSILON = 'ε'

// Ez a táblázatkomponens NFA és ε-NFA átmeneteket ír ki.
export function NfaAtmenetiTabla({
  automata,
  epsilonOszlop,
  cim,
}: {
  automata: ENFA | EpsilonMentesNFA
  epsilonOszlop: boolean
  cim: string
}) {
  const oszlopok = epsilonOszlop ? [...automata.abc, EPSILON] : [...automata.abc]

  return (
    <div className="tabla-doboz">
      <h2>{cim}</h2>
      <table>
        <thead>
          <tr>
            <th>állapot</th>
            {oszlopok.map((jel) => (
              <th key={jel}>{jel}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {automata.allapotok.map((allapot) => (
            <tr key={allapot}>
              <th>{allapot}</th>
              {oszlopok.map((jel) => {
                const celok = automata.atmenetek[allapot][jel] ?? []
                return <td key={`${allapot}-${jel}`}>{celok.length > 0 ? `{ ${celok.join(', ')} }` : '∅'}</td>
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
