import type { ENFA } from '../epsilon-mentesites/logika'
import type { Automaton } from '../../types'

export type MuveletTipus = 'union' | 'intersection' | 'complement' | 'concatenation'

// Ez a segédfüggvény egy helyre gyűjti a név szerinti rendezést,
// hogy mindenhol ugyanaz a stabil sorrend jelenjen meg.
const rendezett = (ertekek: string[]): string[] => {
  // Másolatot rendez, így a bemeneti tömb érintetlen marad.
  return [...ertekek].sort((a, b) => a.localeCompare(b))
}

// Ez a segédfüggvény eltávolítja a duplikátumokat,
// és rögtön rendezett sorrendet is ad.
const rendezettEgyedi = (ertekek: string[]): string[] => {
  // A Set deduplikál, a sort determinisztikus sorrendet ad.
  return [...new Set(ertekek)].sort((a, b) => a.localeCompare(b))
}

// Ez a függvény ellenőrzi, hogy a megadott struktúra valóban teljes DFA legyen.
export const dfaEllenorzes = (dfa: Automaton): void => {
  // Halmazokkal gyorsul a gyakori "benne van-e" ellenőrzés.
  const allapotHalmaz = new Set(dfa.states)
  const abcHalmaz = new Set(dfa.alphabet)

  if (!allapotHalmaz.has(dfa.startState)) {
    throw new Error(`A kezdőállapot nincs az állapotok között: ${dfa.startState}`)
  }

  for (const elfogado of dfa.acceptingStates) {
    if (!allapotHalmaz.has(elfogado)) {
      throw new Error(`Ismeretlen elfogadó állapot: ${elfogado}`)
    }
  }

  for (const allapot of dfa.states) {
    // Az adott állapot teljes átmeneti sora.
    const sor = dfa.transitions[allapot]

    if (!sor) {
      throw new Error(`Hiányzik az átmeneti sor: ${allapot}`)
    }

    for (const jel of dfa.alphabet) {
      const cel = sor[jel]

      if (!cel) {
        throw new Error(`Hiányzó átmenet: ${allapot} --${jel}--> ?`)
      }

      if (!allapotHalmaz.has(cel)) {
        throw new Error(`Ismeretlen célállapot: ${allapot} --${jel}--> ${cel}`)
      }
    }

    for (const jel of Object.keys(sor)) {
      if (!abcHalmaz.has(jel)) {
        throw new Error(`Ismeretlen jel az átmenetben: ${allapot} --${jel}--> ${sor[jel]}`)
      }
    }
  }
}

// Ez a segédfüggvény egy DFA-t "teljessé" tesz egy megadott ábécére.
//
// Ha hiányzik bármelyik jelre átmenet, létrehoz egy nyelőállapotot,
// és oda irányítja a hiányzó átmeneteket.
const teljesDfa = (dfa: Automaton, celAbc: string[], sinkNevAlap: string): Automaton => {
  // Másolatokba épül az eredmény, hogy az input DFA ne módosuljon.
  const ujAllapotok = [...dfa.states]
  const ujAtmenetek: Record<string, Record<string, string>> = {}

  for (const allapot of dfa.states) {
    ujAtmenetek[allapot] = {}

    for (const jel of celAbc) {
      // Ha nincs eredeti átmenet, ideiglenesen üres jelölőérték kerül.
      const eredeti = dfa.transitions[allapot]?.[jel]
      ujAtmenetek[allapot][jel] = eredeti ?? ''
    }
  }

  // A sink név ütközésmentesítéséhez külön változóban épül a tényleges név.
  let sinkNev = sinkNevAlap

  if (ujAllapotok.includes(sinkNev)) {
    let index = 1
    while (ujAllapotok.includes(`${sinkNevAlap}_${index}`)) {
      index += 1
    }
    sinkNev = `${sinkNevAlap}_${index}`
  }

  // Ez a flag dönti el, tényleg szükség van-e nyelőállapotra.
  let kellSink = false

  for (const allapot of ujAllapotok) {
    for (const jel of celAbc) {
      // Az üres jelölőt itt cseréli le sink célállapotra.
      if (ujAtmenetek[allapot][jel] === '') {
        ujAtmenetek[allapot][jel] = sinkNev
        kellSink = true
      }
    }
  }

  if (kellSink) {
    ujAllapotok.push(sinkNev)
    ujAtmenetek[sinkNev] = {}

    for (const jel of celAbc) {
      ujAtmenetek[sinkNev][jel] = sinkNev
    }
  }

  return {
    states: rendezettEgyedi(ujAllapotok),
    alphabet: rendezettEgyedi(celAbc),
    startState: dfa.startState,
    acceptingStates: rendezettEgyedi(dfa.acceptingStates),
    transitions: ujAtmenetek,
  }
}

// Ez a segédfüggvény két DFA ábécéjének unióját adja,
// rendezett és duplikátummentes formában.
const kozosAbc = (a: Automaton, b: Automaton): string[] => {
  // Az unió kell, mert szorzat-konstrukcióban közös ábécén kell működni.
  return rendezettEgyedi([...a.alphabet, ...b.alphabet])
}

// Ez a függvény létrehozza két DFA unióját szorzat-konstrukcióval.
export const dfaUnio = (a: Automaton, b: Automaton): Automaton => {
  // Előfeltétel: mindkét automatát teljessé kell tenni a közös ábécére.
  const abc = kozosAbc(a, b)
  const aTeljes = teljesDfa(a, abc, '__A_SINK__')
  const bTeljes = teljesDfa(b, abc, '__B_SINK__')

  // Bejárt szorzatállapotok a ciklus lezárásához és ismétlések elkerüléséhez.
  const bejart = new Set<string>()
  // BFS-sor a kezdő szorzatállapotból indulva.
  const sor: string[] = [`${aTeljes.startState}|${bTeljes.startState}`]
  // A ténylegesen elért állapotok kerülnek csak a kimenetbe.
  const allapotok: string[] = []
  const atmenetek: Record<string, Record<string, string>> = {}
  // Elfogadó halmaz: unió esetén elég, ha bármely komponens elfogadó.
  const elfogado = new Set<string>()

  while (sor.length > 0) {
    const aktualis = sor.shift()

    if (!aktualis || bejart.has(aktualis)) {
      continue
    }

    bejart.add(aktualis)
    allapotok.push(aktualis)

    // A szorzatállapot szétszedése az eredeti komponensállapotokra.
    const [as, bs] = aktualis.split('|')
    const aElfogado = aTeljes.acceptingStates.includes(as)
    const bElfogado = bTeljes.acceptingStates.includes(bs)

    if (aElfogado || bElfogado) {
      elfogado.add(aktualis)
    }

    atmenetek[aktualis] = {}

    for (const jel of abc) {
      const ac = aTeljes.transitions[as][jel]
      const bc = bTeljes.transitions[bs][jel]
      const kov = `${ac}|${bc}`
      atmenetek[aktualis][jel] = kov

      if (!bejart.has(kov)) {
        sor.push(kov)
      }
    }
  }

  return {
    states: rendezett(allapotok),
    alphabet: abc,
    startState: `${aTeljes.startState}|${bTeljes.startState}`,
    acceptingStates: rendezett([...elfogado]),
    transitions: atmenetek,
  }
}

// Ez a függvény létrehozza két DFA metszetét szorzat-konstrukcióval.
export const dfaMetszet = (a: Automaton, b: Automaton): Automaton => {
  const abc = kozosAbc(a, b)
  const aTeljes = teljesDfa(a, abc, '__A_SINK__')
  const bTeljes = teljesDfa(b, abc, '__B_SINK__')

  // Ugyanaz a bejárási séma, mint uniónál, csak eltérő elfogadási feltétellel.
  const bejart = new Set<string>()
  const sor: string[] = [`${aTeljes.startState}|${bTeljes.startState}`]
  const allapotok: string[] = []
  const atmenetek: Record<string, Record<string, string>> = {}
  const elfogado = new Set<string>()

  while (sor.length > 0) {
    const aktualis = sor.shift()

    if (!aktualis || bejart.has(aktualis)) {
      continue
    }

    bejart.add(aktualis)
    allapotok.push(aktualis)

    // A komponenspár alapján dől el az elfogadás metszet esetén.
    const [as, bs] = aktualis.split('|')
    const aElfogado = aTeljes.acceptingStates.includes(as)
    const bElfogado = bTeljes.acceptingStates.includes(bs)

    if (aElfogado && bElfogado) {
      elfogado.add(aktualis)
    }

    atmenetek[aktualis] = {}

    for (const jel of abc) {
      const ac = aTeljes.transitions[as][jel]
      const bc = bTeljes.transitions[bs][jel]
      const kov = `${ac}|${bc}`
      atmenetek[aktualis][jel] = kov

      if (!bejart.has(kov)) {
        sor.push(kov)
      }
    }
  }

  return {
    states: rendezett(allapotok),
    alphabet: abc,
    startState: `${aTeljes.startState}|${bTeljes.startState}`,
    acceptingStates: rendezett([...elfogado]),
    transitions: atmenetek,
  }
}

// Ez a függvény elkészíti egy DFA komplementerét.
//
// A komplementerhez előbb teljessé tesszük az automatát,
// majd az elfogadó és nem-elfogadó állapotok szerepét felcseréljük.
export const dfaKomplementer = (dfa: Automaton): Automaton => {
  // A komplementer helyes definíciójához teljes DFA szükséges.
  const teljes = teljesDfa(dfa, dfa.alphabet, '__SINK__')
  // Gyors tagságellenőrzés a "nem elfogadó" képzéséhez.
  const elfogadoHalmaz = new Set(teljes.acceptingStates)

  return {
    states: [...teljes.states],
    alphabet: [...teljes.alphabet],
    startState: teljes.startState,
    acceptingStates: teljes.states.filter((allapot) => !elfogadoHalmaz.has(allapot)),
    transitions: teljes.transitions,
  }
}

// Ez a függvény két DFA konkatenációját adja vissza ε-NFA formában.
export const dfaKonkatenacio = (a: Automaton, b: Automaton): ENFA => {
  // Konkatenációhoz a két automata ábécéjének közös kezelése kell.
  const abc = rendezettEgyedi([...a.alphabet, ...b.alphabet])

  // Prefixeléssel elkerülhető az állapotnév-ütközés a két automatában.
  const aTag = (allapot: string) => `A:${allapot}`
  const bTag = (allapot: string) => `B:${allapot}`

  const allapotok = [...a.states.map(aTag), ...b.states.map(bTag)]
  const elfogadoAllapotok = b.acceptingStates.map(bTag)

  // ε-NFA átmeneti tábla: egy jelhez több célállapot tartozhat.
  const atmenetek: Record<string, Record<string, string[]>> = {}

  // Minden állapotot teljes jelkészlettel inicializál a biztonságos indexeléshez.
  for (const allapot of allapotok) {
    atmenetek[allapot] = {}
    for (const jel of abc) {
      atmenetek[allapot][jel] = []
    }
    atmenetek[allapot].ε = []
  }

  // Az A automata determinisztikus átmeneteit 1 elemű listává emeli.
  for (const aAllapot of a.states) {
    for (const jel of a.alphabet) {
      const cel = a.transitions[aAllapot][jel]
      atmenetek[aTag(aAllapot)][jel] = [aTag(cel)]
    }
  }

  // A B automata átmenetei ugyanígy kerülnek be a közös táblába.
  for (const bAllapot of b.states) {
    for (const jel of b.alphabet) {
      const cel = b.transitions[bAllapot][jel]
      atmenetek[bTag(bAllapot)][jel] = [bTag(cel)]
    }
  }

  // Konkatenációs összekötés: A elfogadóból ε-élek B kezdőállapotába.
  for (const aElfogado of a.acceptingStates) {
    atmenetek[aTag(aElfogado)].ε.push(bTag(b.startState))
  }

  return {
    allapotok: rendezett(allapotok),
    abc,
    kezdoAllapot: aTag(a.startState),
    elfogadoAllapotok: rendezettEgyedi(elfogadoAllapotok),
    atmenetek,
  }
}

// Minta 1: az 1-esre végződő bináris szavak DFA-ja.
export const mintaDfaEgy = (): Automaton => ({
  states: ['q0', 'q1'],
  alphabet: ['0', '1'],
  startState: 'q0',
  acceptingStates: ['q1'],
  transitions: {
    q0: { '0': 'q0', '1': 'q1' },
    q1: { '0': 'q0', '1': 'q1' },
  },
})

// Minta 2: páros számú 1-est tartalmazó bináris szavak DFA-ja.
export const mintaDfaKetto = (): Automaton => ({
  states: ['p0', 'p1'],
  alphabet: ['0', '1'],
  startState: 'p0',
  acceptingStates: ['p0'],
  transitions: {
    p0: { '0': 'p0', '1': 'p1' },
    p1: { '0': 'p1', '1': 'p0' },
  },
})
