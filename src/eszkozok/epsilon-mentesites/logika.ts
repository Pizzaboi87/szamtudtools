import type { EdgeRender } from '../../types'

export type Allapot = string
export type BemenetiJel = string

export type ENFA = {
  allapotok: Allapot[]
  abc: BemenetiJel[]
  kezdoAllapot: Allapot
  elfogadoAllapotok: Allapot[]
  atmenetek: Record<Allapot, Record<BemenetiJel, Allapot[]>>
}

export type EpsilonMentesNFA = {
  allapotok: Allapot[]
  abc: BemenetiJel[]
  kezdoAllapot: Allapot
  elfogadoAllapotok: Allapot[]
  atmenetek: Record<Allapot, Record<BemenetiJel, Allapot[]>>
}

const EPSILON = 'ε'

// Ez a segédfüggvény rendezett, duplikátummentes listát készít.
const rendezettEgyedi = (ertekek: string[]): string[] => {
  // A Set eltávolítja az ismétlődéseket, a sort stabil megjelenítést ad.
  return [...new Set(ertekek)].sort((a, b) => a.localeCompare(b))
}

// Ez a segédfüggvény normalizálja az epsilon jelölést.
//
// Támogatott bemenetek:
// - "ε"
// - "eps"
// - "epsilon"
const normalizaltJel = (jel: string): string => {
  // A whitespace eltávolítása megelőzi a kulcsütközéseket (" eps " vs "eps").
  const trimmed = jel.trim()
  // Kisbetűsítés a többféle felhasználói jelölés egységesítéséhez kell.
  const lower = trimmed.toLowerCase()

  if (lower === 'eps' || lower === 'epsilon') {
    return EPSILON
  }

  return trimmed
}

// Ez a segédfüggvény tartományokra tömörít egy karakterlistát.
// Példa: [A,B,C,0,1,2,_] -> ["0-2","A-C","_"].
const karakterTartomanyok = (karakterek: string[]): string[] => {
  // Csak az egykarakteres címkéket lehet ASCII-kód szerint tartományosítani.
  const egykarakteresek = [...new Set(karakterek.filter((k) => k.length === 1))]
    .map((k) => k.charCodeAt(0))
    .sort((a, b) => a - b)

  if (egykarakteresek.length === 0) {
    return []
  }

  // Ebben a tömbben épülnek fel a kész "A-C" jellegű tartományok.
  const tartomanyok: string[] = []
  // A start és prev a futó tartomány elejét és végét tárolja.
  let start = egykarakteresek[0]
  let prev = egykarakteresek[0]

  for (let i = 1; i < egykarakteresek.length; i += 1) {
    // Az aktuális ASCII-kódot hasonlítjuk az előzőhöz.
    const current = egykarakteresek[i]

    if (current === prev + 1) {
      prev = current
      continue
    }

    if (start === prev) {
      tartomanyok.push(String.fromCharCode(start))
    } else {
      tartomanyok.push(`${String.fromCharCode(start)}-${String.fromCharCode(prev)}`)
    }

    start = current
    prev = current
  }

  if (start === prev) {
    tartomanyok.push(String.fromCharCode(start))
  } else {
    tartomanyok.push(`${String.fromCharCode(start)}-${String.fromCharCode(prev)}`)
  }

  return tartomanyok
}

// Ez a segédfüggvény az élcímkéket tömöríti, hogy ne legyen túl hosszú lista.
const tomoritettElCimkek = (labels: string[]): string[] => {
  // Először egységes, rendezett címkelistát készít a további lépésekhez.
  const egyedi = rendezettEgyedi(labels)
  // Az epsilon címkék külön kezelése megtartja az ε vizuális kiemelését.
  const epsilonok = egyedi.filter((l) => l === EPSILON)
  const nemEpsilon = egyedi.filter((l) => l !== EPSILON)

  if (nemEpsilon.length === 0) {
    return epsilonok
  }

  if (nemEpsilon.every((l) => l.length === 1)) {
    const ranges = karakterTartomanyok(nemEpsilon)

    // Ha sok külön elem lenne, egyetlen karakterosztály-szerű címkébe csomagoljuk.
    if (ranges.length >= 4) {
      return [...epsilonok, `[${ranges.join('')}]`]
    }

    return [...epsilonok, ...ranges]
  }

  return [...epsilonok, ...nemEpsilon]
}

// Ez a függvény ellenőrzi, hogy az ε-NFA szerkezete helyes-e.
export const enfaEllenorzese = (nfa: ENFA): void => {
  // Halmazban gyors O(1) tagságvizsgálat használható.
  const allapotHalmaz = new Set(nfa.allapotok)

  if (!allapotHalmaz.has(nfa.kezdoAllapot)) {
    throw new Error(`A kezdőállapot nem szerepel az állapotok között: "${nfa.kezdoAllapot}"`)
  }

  for (const elfogado of nfa.elfogadoAllapotok) {
    if (!allapotHalmaz.has(elfogado)) {
      throw new Error(`Az elfogadó állapot nem szerepel az állapotok között: "${elfogado}"`)
    }
  }

  for (const allapot of nfa.allapotok) {
    if (!nfa.atmenetek[allapot]) {
      throw new Error(`Hiányzik az átmeneti sor ehhez az állapothoz: "${allapot}"`)
    }

    // A kulcs párok bejárása biztosítja, hogy minden explicit átmenet ellenőrződjön.
    for (const [jelKulcs, celLista] of Object.entries(nfa.atmenetek[allapot])) {
      const jel = normalizaltJel(jelKulcs)

      if (jel !== EPSILON && !nfa.abc.includes(jel)) {
        throw new Error(`Ismeretlen bemeneti jel: "${jel}" (állapot: "${allapot}")`)
      }

      if (!Array.isArray(celLista)) {
        throw new Error(`Az átmenet célja tömb kell legyen: állapot="${allapot}", jel="${jel}"`)
      }

      for (const celAllapot of celLista) {
        if (!allapotHalmaz.has(celAllapot)) {
          throw new Error(
            `Az átmenet ismeretlen célállapotba mutat: "${allapot}" --${jel}--> "${celAllapot}"`,
          )
        }
      }
    }
  }
}

// Ez a függvény normalizálja az ε-NFA átmeneti kulcsait.
//
// Például:
// - eps -> ε
// - epsilon -> ε
export const enfaNormalizalasa = (nfa: ENFA): ENFA => {
  // Új táblát épít, hogy a bemeneti objektum változatlan maradjon.
  const ujAtmenetek: Record<Allapot, Record<BemenetiJel, Allapot[]>> = {}

  for (const allapot of nfa.allapotok) {
    ujAtmenetek[allapot] = {}

    for (const [jelKulcs, celok] of Object.entries(nfa.atmenetek[allapot] ?? {})) {
      const jel = normalizaltJel(jelKulcs)
      // Azonos normalizált jelhez tartozó célállapot-listák összevonása.
      const eddigi = ujAtmenetek[allapot][jel] ?? []
      ujAtmenetek[allapot][jel] = rendezettEgyedi([...eddigi, ...celok])
    }
  }

  return {
    allapotok: [...nfa.allapotok],
    abc: [...nfa.abc.map(normalizaltJel).filter((jel) => jel !== EPSILON)],
    kezdoAllapot: nfa.kezdoAllapot,
    elfogadoAllapotok: [...nfa.elfogadoAllapotok],
    atmenetek: ujAtmenetek,
  }
}

// Ez a függvény visszaadja egy állapot ε-zárását.
export const epsilonZaras = (nfa: ENFA, kiinduloAllapot: Allapot): Set<Allapot> => {
  // A zárás a kiindulóból csak ε-éleken elérhető állapotok halmaza.
  const zaras = new Set<Allapot>()
  // BFS-sor: feldolgozandó, de még nem lezárt állapotok.
  const sor: Allapot[] = [kiinduloAllapot]

  while (sor.length > 0) {
    const aktualis = sor.shift()

    if (!aktualis) {
      continue
    }

    if (zaras.has(aktualis)) {
      continue
    }

    zaras.add(aktualis)

    // Csak ε címkéjű éleket követ az algoritmus.
    const epsilonCelok = nfa.atmenetek[aktualis][EPSILON] ?? []

    for (const cel of epsilonCelok) {
      if (!zaras.has(cel)) {
        sor.push(cel)
      }
    }
  }

  return zaras
}

// Ez a függvény minden állapothoz kiszámolja az ε-zárást.
export const epsilonZarasok = (nfa: ENFA): Record<Allapot, Allapot[]> => {
  // Állapotonkénti cache: későbbi számítások ebből dolgoznak.
  const eredmeny: Record<Allapot, Allapot[]> = {}

  for (const allapot of nfa.allapotok) {
    eredmeny[allapot] = rendezettEgyedi([...epsilonZaras(nfa, allapot)])
  }

  return eredmeny
}

// Ez a függvény elvégzi az ε-mentesítést.
export const epsilonMentesites = (nfa: ENFA): EpsilonMentesNFA => {
  enfaEllenorzese(nfa)

  // Az ε-zárások előszámítása csökkenti az ismételt bejárások számát.
  const zarasok = epsilonZarasok(nfa)
  // Halmaz a gyors elfogadóállapot-ellenőrzéshez.
  const elfogadoHalmaz = new Set(nfa.elfogadoAllapotok)

  const ujAtmenetek: Record<Allapot, Record<BemenetiJel, Allapot[]>> = {}

  for (const allapot of nfa.allapotok) {
    ujAtmenetek[allapot] = {}

    for (const jel of nfa.abc) {
      // A gyűjtő halmaz deduplikálja az indirekt elérési útvonalakat.
      const gyujto = new Set<Allapot>()

      // Végigmegyünk az aktuális állapot ε-zárásán.
      for (const zarasAllapot of zarasok[allapot]) {
        // A záráson belüli állapotból induló, nem-epsilon jelű átmenetek.
        const kozvetlenCelok = nfa.atmenetek[zarasAllapot][jel] ?? []

        // A jelre elért állapotok ε-zárását is hozzáadjuk.
        for (const kozvetlenCel of kozvetlenCelok) {
          for (const vegsoCel of zarasok[kozvetlenCel]) {
            gyujto.add(vegsoCel)
          }
        }
      }

      ujAtmenetek[allapot][jel] = rendezettEgyedi([...gyujto])
    }
  }

  const ujElfogadoAllapotok = nfa.allapotok.filter((allapot) => {
    // Ha az állapot ε-zárásában van elfogadó állapot, akkor az új NFA-ban is elfogadó.
    return zarasok[allapot].some((zarasAllapot) => elfogadoHalmaz.has(zarasAllapot))
  })

  return {
    allapotok: [...nfa.allapotok],
    abc: [...nfa.abc],
    kezdoAllapot: nfa.kezdoAllapot,
    elfogadoAllapotok: rendezettEgyedi(ujElfogadoAllapotok),
    atmenetek: ujAtmenetek,
  }
}

// Ez a függvény összegzi, hány ε-átmenet van.
export const epsilonAtmenetekSzama = (nfa: ENFA): number => {
  // Akkumulátor az összes ε-él darabszámához.
  let darab = 0

  for (const allapot of nfa.allapotok) {
    darab += (nfa.atmenetek[allapot][EPSILON] ?? []).length
  }

  return darab
}

// Ez a függvény él-listává alakít egy (ε-)NFA-t a kirajzoláshoz.
export const nfaElLista = (
  nfa: ENFA | EpsilonMentesNFA,
  opcio?: { epsilonMegjelenitese?: boolean },
): EdgeRender[] => {
  // Konfiguráció: alapértelmezés szerint az ε-élek látszanak.
  const epsilonMegjelenitese = opcio?.epsilonMegjelenitese ?? true
  // Kulcs: source=>target, érték: összevont címkék ugyanarra az élre.
  const grouped = new Map<string, { source: string; target: string; labels: string[] }>()

  for (const source of nfa.allapotok) {
    // Az adott forrásállapot teljes átmeneti sora.
    const sor = nfa.atmenetek[source]

    for (const [jelKulcs, celok] of Object.entries(sor)) {
      const jel = normalizaltJel(jelKulcs)

      if (jel === EPSILON && !epsilonMegjelenitese) {
        continue
      }

      for (const cel of celok) {
        // A kulcs azonosítja a forrás-cél párt összevonáshoz.
        const kulcs = `${source}=>${cel}`
        const jelenlegi = grouped.get(kulcs)

        if (!jelenlegi) {
          grouped.set(kulcs, { source, target: cel, labels: [jel] })
          continue
        }

        jelenlegi.labels.push(jel)
      }
    }
  }

  return [...grouped.values()].map((edge) => ({
    source: edge.source,
    target: edge.target,
    labels: tomoritettElCimkek(edge.labels),
  }))
}

// Ez egy minta ε-NFA, amit a tool induláskor betölt.
export const mintaENfa = (): ENFA => ({
  allapotok: ['q0', 'q1', 'q2', 'q3'],
  abc: ['0', '1'],
  kezdoAllapot: 'q0',
  elfogadoAllapotok: ['q3'],
  atmenetek: {
    q0: { ε: ['q1', 'q2'], '0': [], '1': [] },
    q1: { ε: [], '0': ['q1'], '1': ['q3'] },
    q2: { ε: [], '0': ['q3'], '1': ['q2'] },
    q3: { ε: [], '0': ['q3'], '1': ['q3'] },
  },
})
