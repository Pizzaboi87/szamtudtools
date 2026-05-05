import type { Automaton, EdgeRender } from '../../types'

const DIGITS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

// Egy maradékszámból állapotnevet készít.
// Példa: 0 -> q0, 7 -> q7.
const stateName = (remainder: number): string => `q${remainder}`

// Egy számjegyértékből karaktert készít.
// Példa: 10 -> A, 15 -> F.
const digitLabel = (value: number): string => DIGITS[value]

// Validálja a felhasználói paramétereket.
//
// Visszatérési érték:
// - hibaüzenet, ha valami rossz
// - különben a parsolt (n, m) számok
export const parameterekEllenorzese = (nInput: string, mInput: string): { error: string } | { n: number; m: number } => {
  // A szöveges mezőket számmá alakítjuk.
  // Az n jelöli az oszthatóság modulóját (mod n).
  const n = Number.parseInt(nInput, 10)
  // Az m jelöli a számrendszer alapját (m-es számrendszer).
  const m = Number.parseInt(mInput, 10)

  // Ha n nem pozitív egész, akkor hibát adunk vissza.
  if (!Number.isInteger(n) || n < 1) {
    return { error: 'Az n csak pozitív egész lehet (n >= 1).' }
  }

  // Ha m nincs 2 és 36 között, akkor hibát adunk vissza.
  if (!Number.isInteger(m) || m < 2 || m > 36) {
    return { error: 'Az m csak 2 és 36 közötti egész lehet.' }
  }

  // Ha minden rendben, visszaadjuk a kész paramétereket.
  return { n, m }
}

// Felépíti az n-nel oszthatóságot felismerő DFA-t m-es számrendszerben.
//
// Ötlet nagyon egyszerűen:
// - Minden állapot egy maradékot jelent (0..n-1).
// - Új számjegy beolvasásakor új maradékot számolunk.
export const oszthatosagiDfaEpitese = (n: number, m: number): Automaton => {
  // Létrehozzuk az állapotok listáját: q0, q1, ... q(n-1).
  // Az i index közvetlenül a maradék értéke, ezért lesz q{i}.
  const states = Array.from({ length: n }, (_, i) => stateName(i))

  // Létrehozzuk az ábécét: 0..m-1 (karakterként, pl. 0..9, A..Z).
  // Az i index itt a számjegy numerikus értéke, ezt alakítjuk címkévé.
  const alphabet = Array.from({ length: m }, (_, i) => digitLabel(i))

  // Ebbe építjük az átmeneti táblát.
  const transitions: Automaton['transitions'] = {}

  // Végigmegyünk minden lehetséges maradékon.
  for (let remainder = 0; remainder < n; remainder += 1) {
    // A ciklusváltozó az aktuális maradékosztályt reprezentálja.
    const source = stateName(remainder)

    // Előkészítjük az adott forrásállapot átmeneteit.
    transitions[source] = {}

    // Végigmegyünk az összes lehetséges input számjegyen.
    for (let digit = 0; digit < m; digit += 1) {
      // Ez a kulcsképlet:
      // ha eddig remainder volt a maradék,
      // és jön egy digit számjegy m-es alapban,
      // akkor az új maradék: (remainder * m + digit) mod n.
      // A képlet a helyiértékes számábrázolásból jön:
      // a régi értéket m-mel szorozza, majd hozzáadja az új számjegyet.
      const nextRemainder = (remainder * m + digit) % n

      // Eltároljuk az átmenetet.
      transitions[source][digitLabel(digit)] = stateName(nextRemainder)
    }
  }

  // q0 a kezdő és elfogadó állapot is (mert 0 maradék jelenti az oszthatóságot).
  return {
    states,
    alphabet,
    startState: 'q0',
    acceptingStates: ['q0'],
    transitions,
  }
}

// Az átmeneti táblát él-listává alakítja.
//
// Plusz: összevonja az azonos célállapotú címkéket,
// hogy kevesebb, olvashatóbb nyíl legyen.
export const elListaKeszites = (automaton: Automaton): EdgeRender[] => {
  // Ide gyűjtjük a kész éleket.
  const edges: EdgeRender[] = []

  // Végigmegyünk minden forrásállapoton.
  for (const source of automaton.states) {
    // Ebben ideiglenesen célállapot szerint csoportosítjuk a címkéket.
    // A kulcs a célállapot, az érték az oda mutató bemeneti jelek listája.
    const grouped = new Map<string, string[]>()

    // Végigmegyünk az összes ábécéjelen.
    for (const symbol of automaton.alphabet) {
      // Megnézzük, az adott jel hova visz ebből a forrásból.
      // Az adott forrás és szimbólum determinisztikus célállapota.
      const target = automaton.transitions[source][symbol]

      // Ha még nincs lista ehhez a célhoz, üressel kezdünk.
      // Az eddig gyűjtött címkék újrahasznosítása vagy üres lista indítása.
      const labels = grouped.get(target) ?? []

      // Hozzáadjuk a mostani jelet.
      labels.push(symbol)
      grouped.set(target, labels)
    }

    // A csoportosított adatot átalakítjuk tényleges él-objektummá.
    for (const [target, labels] of grouped) {
      edges.push({ source, target, labels })
    }
  }

  return edges
}

// Kiértékel egy tesztszót az adott (n, m) szerint.
//
// - hibaüzenet, ha rossz a szó
// - különben maradék + elfogadott-e
export const szoKiertekelese = (
  wordInput: string,
  n: number,
  m: number,
): { error?: string; remainder?: number; accepted?: boolean } => {
  // Letisztítjuk a bemenetet és nagybetűsítjük (A..Z miatt).
  const trimmed = wordInput.trim().toUpperCase()

  // Üres szó esetén nincs mit számolni.
  if (!trimmed) {
    return { error: 'Adj meg legalább egy számjegyet.' }
  }

  // Ha van előjel (+ vagy -), azt levesszük.
  // A DFA szempontból az előjel nem része az m-es számjegysorozatnak.
  const unsigned = trimmed.startsWith('+') || trimmed.startsWith('-') ? trimmed.slice(1) : trimmed

  // Ha csak előjel volt, de számjegy nincs, az hiba.
  if (!unsigned) {
    return { error: 'A jel után legalább egy számjegy kell.' }
  }

  // Ebből építjük lépésenként a maradékot.
  // A maradékot balról jobbra, online módon frissíti a ciklus.
  let remainder = 0

  // Végigmegyünk karakterenként a számon.
  for (const char of unsigned) {
    // Megkeressük a karakter értékét a DIGITS-ben.
    // A karakter pozíciója a DIGITS stringben adja a numerikus értéket.
    const value = DIGITS.indexOf(char)

    // Ha a karakter nem érvényes ebben az alapban, azonnal hibát adunk.
    if (value < 0 || value >= m) {
      return { error: `Érvénytelen számjegy a(z) ${m}-es számrendszerhez: ${char}` }
    }

    // Frissítjük a maradékot ugyanazzal a képlettel, mint a DFA átmeneteinél.
    remainder = (remainder * m + value) % n
  }

  // A szó elfogadott, ha a végső maradék 0.
  return {
    remainder,
    accepted: remainder === 0,
  }
}
