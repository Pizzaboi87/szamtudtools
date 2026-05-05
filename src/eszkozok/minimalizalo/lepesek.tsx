import type { MinimalizalasLepes } from './logika'

// Ez a komponens a minimalizálás lépéseit mutatja táblázatos formában,
// hogy könnyen követhető legyen a partíció-finomítás logikája.
export function MinimalizalasiLepesekTabla({
  lepesek,
  abc,
}: {
  lepesek: MinimalizalasLepes[]
  abc: string[]
}) {
  return (
    <section className="subeszkoz-kartya">
      <h2>Minimalizálás lépései</h2>

      {lepesek.map((lepes) => (
        <div className="tabla-doboz" key={lepes.lepesSzam}>
          <h3>{lepes.lepesSzam}. lépés</h3>

          <p className="partition-list">
            {lepes.particiok.map((particio) => `${particio.azonosito} = { ${particio.allapotok.join(', ')} }`).join('   |   ')}
          </p>

          <table>
            <thead>
              <tr>
                <th>Állapot</th>
                <th>Partíció</th>
                {abc.map((jel) => (
                  <th key={jel}>{jel}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {lepes.sorok.map((sor) => (
                <tr key={`${lepes.lepesSzam}-${sor.allapot}`}>
                  <th>{sor.allapot}</th>
                  <td>{sor.particio}</td>
                  {abc.map((jel) => (
                    <td key={`${sor.allapot}-${jel}`}>{sor.atmenetek[jel]}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </section>
  )
}
