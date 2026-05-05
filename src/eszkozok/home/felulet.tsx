import { LepcsozetesNezet } from '../../komponensek/LepcsozetesNezet'
import type { ToolId } from '../../types'

type EszkozInformacio = {
  id: ToolId
  title: string
  summary: string
}

const ESZKOZOK: EszkozInformacio[] = [
  {
    id: 'divisibility',
    title: 'n oszthatóság m számrendszerben',
    summary: 'DFA-generálás maradék-osztályokkal, vizuális állapot-gráffal és átmeneti táblával.',
  },
  {
    id: 'minimizer',
    title: 'DFA minimalizáló alkalmazás',
    summary: 'Graphviz DOT bemenetből minimális DFA előállítása, lépésenként követhető bontással.',
  },
  {
    id: 'epsilon-elimination',
    title: 'ε-mentesítés NFA automatában',
    summary: 'ε-zárások számítása DOT alapú ε-NFA-n, majd ε-mentes NFA kimenet táblával és ábrával.',
  },
  {
    id: 'language-operations',
    title: 'Nyelvi műveletek automata szinten',
    summary: 'Unió, metszet, komplementer és konkatenáció külön bemeneti és eredményautomatákkal.',
  },
]

// A főoldal nézet.
export function KezdolapNezet({ eszkozMegnyitasa }: { eszkozMegnyitasa: (eszkoz: ToolId) => void }) {
  return (
    <LepcsozetesNezet className="fooldal-nezet" ariaLabel="Főoldal">
      <div className="fokartya">
        <img className="fokep-logo" src="/szte.png" alt="SZTE logó" />
        <p className="felirat-sor">Számítástudomány eszköztár</p>
        <h1>Automataelméleti webapp gyakorláshoz és szemléltetéshez</h1>
        <p>
          Ez a felület a Számítástudomány tárgy automatás témáihoz készült: formális nyelvi feladatok megoldása,
          lépésről lépésre követhető algoritmusok és vizuális állapotgráfok egy helyen.
        </p>
      </div>

      <div className="eszkoz-racs">
        {ESZKOZOK.map((eszkoz) => (
          <article className="eszkoz-kartya" key={eszkoz.title}>
            <p className="eszkoz-allapot">Elérhető</p>
            <h2>{eszkoz.title}</h2>
            <p>{eszkoz.summary}</p>
            <button type="button" className="gomb open-gomb" onClick={() => eszkozMegnyitasa(eszkoz.id)}>
              Megnyitás
            </button>
          </article>
        ))}
      </div>
    </LepcsozetesNezet>
  )
}
