export type Allapot = string
export type BemenetiJel = string

export type DFA = {
  allapotok: Allapot[]
  abc: BemenetiJel[]
  kezdoAllapot: Allapot
  elfogadoAllapotok: Allapot[]
  atmenetek: Record<Allapot, Record<BemenetiJel, Allapot>>
}

export type MinimalizaltDFA = {
  allapotok: Allapot[]
  abc: BemenetiJel[]
  kezdoAllapot: Allapot
  elfogadoAllapotok: Allapot[]
  atmenetek: Record<Allapot, Record<BemenetiJel, Allapot>>
  allapotCsoportok: Record<Allapot, Allapot[]>
}

export type MinimalizalasLepes = {
  lepesSzam: number
  particiok: Array<{ azonosito: string; allapotok: Allapot[] }>
  sorok: Array<{ allapot: Allapot; particio: string; atmenetek: Record<BemenetiJel, string> }>
}

// Ez a függvény ellenőrzi, hogy a megadott DFA szerkezetileg helyes-e.
//
// Egyszerűen:
// 1) Megnézi, hogy a kezdő és elfogadó állapotok léteznek-e.
// 2) Megnézi, hogy minden állapotból minden jelre van-e átmenet.
// 3) Megnézi, hogy az átmenetek csak létező állapotokra és jelekre mutatnak-e.
export const dfaEllenorzese = (dfa: DFA): void => {
  // Gyors kereséshez halmazokba tesszük az állapotokat és az ábécét.
  const allapotHalmaz = new Set(dfa.allapotok)
  const abcHalmaz = new Set(dfa.abc)

  // Ha a kezdőállapot nem szerepel az állapotok között, az hiba.
  if (!allapotHalmaz.has(dfa.kezdoAllapot)) {
    throw new Error(`A kezdőállapot nem szerepel az állapotok között: "${dfa.kezdoAllapot}"`)
  }

  // Végigmegyünk az elfogadó állapotokon.
  for (const elfogadoAllapot of dfa.elfogadoAllapotok) {
    // Ha bármelyik elfogadó állapot nem létezik, az hiba.
    if (!allapotHalmaz.has(elfogadoAllapot)) {
      throw new Error(`Az elfogadó állapot nem szerepel az állapotok között: "${elfogadoAllapot}"`)
    }
  }

  // Végigmegyünk az összes állapoton.
  for (const allapot of dfa.allapotok) {
    // Minden állapothoz kell tartoznia átmeneti sornak.
    if (!dfa.atmenetek[allapot]) {
      throw new Error(`Hiányzik az átmeneti sor ehhez az állapothoz: "${allapot}"`)
    }

    // Végigmegyünk az ábécé összes jelén.
    for (const bemenetiJel of dfa.abc) {
      // Teljes DFA-ban minden állapotból minden jelre pontosan egy átmenet kell.
      if (!(bemenetiJel in dfa.atmenetek[allapot])) {
        throw new Error(`Hiányzik az átmenet: állapot="${allapot}", jel="${bemenetiJel}"`)
      }

      // Megnézzük az átmenet célállapotát.
      const celAllapot = dfa.atmenetek[allapot][bemenetiJel]

      // Ha a célállapot nem létezik, az hiba.
      if (!allapotHalmaz.has(celAllapot)) {
        throw new Error(
          `Az átmenet ismeretlen célállapotba mutat: "${allapot}" --${bemenetiJel}--> "${celAllapot}"`,
        )
      }
    }
  }

  // Végigmegyünk az átmeneti tábla kulcsain is.
  for (const allapot of Object.keys(dfa.atmenetek)) {
    // Ha az átmeneti táblában extra, ismeretlen állapot szerepel, az hiba.
    if (!allapotHalmaz.has(allapot)) {
      throw new Error(`Az átmeneti tábla ismeretlen állapotot tartalmaz: "${allapot}"`)
    }

    // Végigmegyünk az adott állapothoz tartozó jelkulcsokon.
    for (const bemenetiJel of Object.keys(dfa.atmenetek[allapot])) {
      // Ha az átmeneti táblában extra, ismeretlen jel szerepel, az hiba.
      if (!abcHalmaz.has(bemenetiJel)) {
        throw new Error(`Az átmeneti tábla ismeretlen bemeneti jelet tartalmaz: "${bemenetiJel}"`)
      }
    }
  }
}

// Ez belső segédfüggvény: megkeresi a kezdőállapotból elérhető állapotokat.
//
// Módszer: szélességi bejárás (BFS).
const elerhetoAllapotokKeresese = (dfa: DFA): Set<Allapot> => {
  // Ide tesszük azokat az állapotokat, amelyeket már bejártunk.
  const bejartAllapotok = new Set<Allapot>()

  // Ez a sor a következő feldolgozandó állapotokat tartalmazza.
  const sor: Allapot[] = [dfa.kezdoAllapot]

  // Addig dolgozunk, amíg van elem a sorban.
  while (sor.length > 0) {
    // Kivesszük a sor elejét.
    const aktualisAllapot = sor.shift()

    // Biztonsági ellenőrzés: ha valamiért undefined lenne, átugorjuk.
    if (!aktualisAllapot) {
      continue
    }

    // Ha ezt már bejártuk, nem dolgozzuk fel újra.
    if (bejartAllapotok.has(aktualisAllapot)) {
      continue
    }

    // Megjelöljük bejártnak.
    bejartAllapotok.add(aktualisAllapot)

    // Végigmegyünk az összes bemeneti jelen.
    for (const bemenetiJel of dfa.abc) {
      // Megnézzük a következő állapotot.
      const kovetkezoAllapot = dfa.atmenetek[aktualisAllapot][bemenetiJel]

      // Ha még nem jártuk be, sorba tesszük későbbre.
      if (!bejartAllapotok.has(kovetkezoAllapot)) {
        sor.push(kovetkezoAllapot)
      }
    }
  }

  return bejartAllapotok
}

// Ez belső segédfüggvény: eltávolítja a nem elérhető állapotokat.
const nemElerhetoAllapotokEltavolitasa = (dfa: DFA): DFA => {
  // Meghatározzuk az elérhető állapotokat.
  const elerhetoAllapotok = elerhetoAllapotokKeresese(dfa)

  // Csak az elérhető állapotokat tartjuk meg.
  const szurtAllapotok = dfa.allapotok.filter((allapot) => elerhetoAllapotok.has(allapot))

  // Az elfogadókból is csak az elérhetőket tartjuk meg.
  const szurtElfogadoAllapotok = dfa.elfogadoAllapotok.filter((allapot) => elerhetoAllapotok.has(allapot))

  // Új átmeneti táblát építünk a megtartott állapotokra.
  const szurtAtmenetek: Record<Allapot, Record<BemenetiJel, Allapot>> = {}

  // Végigmegyünk a megtartott állapotokon.
  for (const allapot of szurtAllapotok) {
    szurtAtmenetek[allapot] = {}

    // Végigmegyünk az ábécé jelein és másoljuk az átmenetet.
    for (const bemenetiJel of dfa.abc) {
      szurtAtmenetek[allapot][bemenetiJel] = dfa.atmenetek[allapot][bemenetiJel]
    }
  }

  return {
    allapotok: szurtAllapotok,
    abc: [...dfa.abc],
    kezdoAllapot: dfa.kezdoAllapot,
    elfogadoAllapotok: szurtElfogadoAllapotok,
    atmenetek: szurtAtmenetek,
  }
}

// Segédfüggvény: stabil rendezés állapotnevekhez.
const allapotokRendezese = (allapotok: Allapot[]): Allapot[] => {
  return [...allapotok].sort((a, b) => a.localeCompare(b))
}

// Segédfüggvény: partícióból stabil kulcsot készít.
const particioKulcs = (particio: Allapot[]): string => {
  return allapotokRendezese(particio).join('|')
}

// Segédfüggvény: megadja, hogy egy állapot melyik partícióban van.
const allapotbolParticioIndex = (particiok: Allapot[][]): Map<Allapot, number> => {
  const eredmeny = new Map<Allapot, number>()

  // Végigmegyünk a partíciókon indexszel együtt.
  particiok.forEach((particio, index) => {
    // Végigmegyünk az adott partíció állapotain.
    for (const allapot of particio) {
      eredmeny.set(allapot, index)
    }
  })

  return eredmeny
}

// Segédfüggvény: egy finomítási lépés a partíciókon.
const particiokFinomitasa = (dfa: DFA, particiok: Allapot[][]): Allapot[][] => {
  const particioIndexek = allapotbolParticioIndex(particiok)
  const ujParticiok: Allapot[][] = []

  // Végigmegyünk a jelenlegi partíciókon.
  for (const particio of particiok) {
    const vedrek = new Map<string, Allapot[]>()

    // Végigmegyünk a partíció állapotain.
    for (const allapot of particio) {
      // Minden állapothoz viselkedési aláírást készítünk.
      const alairas = dfa.abc
        .map((bemenetiJel) => {
          const celAllapot = dfa.atmenetek[allapot][bemenetiJel]
          const celParticioIndex = particioIndexek.get(celAllapot)

          // Ha nincs partícióindex, az belső hiba.
          if (celParticioIndex === undefined) {
            throw new Error(`Belső hiba: a célállapothoz nincs partíció: "${celAllapot}"`)
          }

          return `${bemenetiJel}:${celParticioIndex}`
        })
        .join(',')

      // Ha ehhez az aláíráshoz még nincs csoport, létrehozzuk.
      if (!vedrek.has(alairas)) {
        vedrek.set(alairas, [])
      }

      // Betesszük az állapotot a megfelelő csoportba.
      vedrek.get(alairas)?.push(allapot)
    }

    // Minden csoportból új partíció lesz.
    for (const ujParticio of vedrek.values()) {
      ujParticiok.push(allapotokRendezese(ujParticio))
    }
  }

  return ujParticiok.sort((a, b) => particioKulcs(a).localeCompare(particioKulcs(b)))
}

// Segédfüggvény: eldönti, hogy két partíciórendszer megegyezik-e.
const particiokAzonosakE = (elso: Allapot[][], masodik: Allapot[][]): boolean => {
  // Ha eltér a darabszám, biztosan nem azonosak.
  if (elso.length !== masodik.length) {
    return false
  }

  const normalizaltElso = elso.map(particioKulcs).sort()
  const normalizaltMasodik = masodik.map(particioKulcs).sort()

  // Végigmegyünk index alapján és összehasonlítjuk.
  for (let i = 0; i < normalizaltElso.length; i += 1) {
    if (normalizaltElso[i] !== normalizaltMasodik[i]) {
      return false
    }
  }

  return true
}

// Ez a segédfüggvény emberbarát azonosítókat ad a partícióknak.
//
// Jelölés:
// - R / R1 / R2 ... a nem elfogadó csoportokra
// - F / F1 / F2 ... az elfogadó csoportokra
const particioAzonositok = (particiok: Allapot[][], elfogadoHalmaz: Set<Allapot>): string[] => {
  let rDb = 0
  let fDb = 0

  return particiok.map((particio) => {
    const teljesenElfogado = particio.every((allapot) => elfogadoHalmaz.has(allapot))

    if (teljesenElfogado) {
      fDb += 1
      return fDb === 1 ? 'F' : `F${fDb}`
    }

    rDb += 1
    return rDb === 1 ? 'R' : `R${rDb}`
  })
}

// Ez a függvény lépésről lépésre visszaadja a minimalizálási folyamatot.
export const minimalizalasLepesei = (bemenetiDfa: DFA): MinimalizalasLepes[] => {
  dfaEllenorzese(bemenetiDfa)
  const dfa = nemElerhetoAllapotokEltavolitasa(bemenetiDfa)

  const elfogadoHalmaz = new Set(dfa.elfogadoAllapotok)
  const elfogadok = allapotokRendezese(dfa.allapotok.filter((allapot) => elfogadoHalmaz.has(allapot)))
  const nemElfogadoak = allapotokRendezese(dfa.allapotok.filter((allapot) => !elfogadoHalmaz.has(allapot)))

  let particiok: Allapot[][] = []

  if (nemElfogadoak.length > 0) {
    particiok.push(nemElfogadoak)
  }

  if (elfogadok.length > 0) {
    particiok.push(elfogadok)
  }

  const lepesek: MinimalizalasLepes[] = []
  let lepesSzam = 1

  while (true) {
    const azonositok = particioAzonositok(particiok, elfogadoHalmaz)
    const allapotIndex = allapotbolParticioIndex(particiok)

    const sorok = dfa.allapotok.map((allapot) => {
      const particioIndex = allapotIndex.get(allapot)

      if (particioIndex === undefined) {
        throw new Error(`Belső hiba: nem található partíció ehhez az állapothoz: "${allapot}"`)
      }

      const atmenetek: Record<BemenetiJel, string> = {}

      for (const bemenetiJel of dfa.abc) {
        const celAllapot = dfa.atmenetek[allapot][bemenetiJel]
        const celParticioIndex = allapotIndex.get(celAllapot)

        if (celParticioIndex === undefined) {
          throw new Error(`Belső hiba: nem található célpartíció ehhez: "${celAllapot}"`)
        }

        atmenetek[bemenetiJel] = azonositok[celParticioIndex]
      }

      return {
        allapot,
        particio: azonositok[particioIndex],
        atmenetek,
      }
    })

    lepesek.push({
      lepesSzam,
      particiok: particiok.map((particio, index) => ({
        azonosito: azonositok[index],
        allapotok: [...particio],
      })),
      sorok,
    })

    const ujParticiok = particiokFinomitasa(dfa, particiok)

    if (particiokAzonosakE(particiok, ujParticiok)) {
      break
    }

    particiok = ujParticiok
    lepesSzam += 1
  }

  return lepesek
}

// Ez a fő függvény: minimalizál egy DFA-t.
export const dfaMinimalizalasa = (bemenetiDfa: DFA): MinimalizaltDFA => {
  // Előbb érvényesítjük a bemenetet.
  dfaEllenorzese(bemenetiDfa)

  // A nem elérhető állapotok eltávolítása után dolgozunk tovább.
  const dfa = nemElerhetoAllapotokEltavolitasa(bemenetiDfa)

  const elfogadoHalmaz = new Set(dfa.elfogadoAllapotok)

  // Külön listába gyűjtjük az elfogadó állapotokat.
  const elfogadok = allapotokRendezese(dfa.allapotok.filter((allapot) => elfogadoHalmaz.has(allapot)))

  // Külön listába gyűjtjük a nem elfogadó állapotokat.
  const nemElfogadoak = allapotokRendezese(dfa.allapotok.filter((allapot) => !elfogadoHalmaz.has(allapot)))

  let particiok: Allapot[][] = []

  // Ha vannak nem elfogadók, külön kezdő partíciót kapnak.
  if (nemElfogadoak.length > 0) {
    particiok.push(nemElfogadoak)
  }

  // Ha vannak elfogadók, külön kezdő partíciót kapnak.
  if (elfogadok.length > 0) {
    particiok.push(elfogadok)
  }

  // Addig finomítunk, amíg stabil nem lesz a partíciórendszer.
  while (true) {
    const ujParticiok = particiokFinomitasa(dfa, particiok)

    if (particiokAzonosakE(particiok, ujParticiok)) {
      particiok = ujParticiok
      break
    }

    particiok = ujParticiok
  }

  // Minden végső partícióból egy új minimális állapot lesz.
  const ujAllapotNevek = particiok.map((_, index) => `M${index}`)

  const allapotCsoportok: Record<Allapot, Allapot[]> = {}
  const regiAllapotbolUjAllapot = new Map<Allapot, Allapot>()

  // Végigmegyünk a végső partíciókon.
  particiok.forEach((particio, index) => {
    const ujAllapot = ujAllapotNevek[index]
    allapotCsoportok[ujAllapot] = [...particio]

    // Végigmegyünk a partíció elemein.
    for (const regiAllapot of particio) {
      regiAllapotbolUjAllapot.set(regiAllapot, ujAllapot)
    }
  })

  const ujAtmenetek: Record<Allapot, Record<BemenetiJel, Allapot>> = {}

  // Végigmegyünk a partíciókon, és képviselő alapján építjük az új átmeneteket.
  particiok.forEach((particio, index) => {
    const kepviseloAllapot = particio[0]
    const ujAllapot = ujAllapotNevek[index]
    ujAtmenetek[ujAllapot] = {}

    // Végigmegyünk az ábécé minden jelén.
    for (const bemenetiJel of dfa.abc) {
      const regiCelAllapot = dfa.atmenetek[kepviseloAllapot][bemenetiJel]
      const ujCelAllapot = regiAllapotbolUjAllapot.get(regiCelAllapot)

      // Ha nincs új célállapot, az belső hiba.
      if (!ujCelAllapot) {
        throw new Error(`Belső hiba: nem található új célállapot ehhez: "${regiCelAllapot}"`)
      }

      ujAtmenetek[ujAllapot][bemenetiJel] = ujCelAllapot
    }
  })

  const ujKezdoAllapot = regiAllapotbolUjAllapot.get(dfa.kezdoAllapot)

  // Ha nem találjuk az új kezdőt, az belső hiba.
  if (!ujKezdoAllapot) {
    throw new Error('Belső hiba: nem található az új kezdőállapot.')
  }

  // Azok az új állapotok lesznek elfogadók, amelyek csoportjában volt régi elfogadó.
  const ujElfogadoAllapotok = particiok
    .map((particio, index) => ({ particio, ujAllapot: ujAllapotNevek[index] }))
    .filter(({ particio }) => particio.some((allapot) => elfogadoHalmaz.has(allapot)))
    .map(({ ujAllapot }) => ujAllapot)

  return {
    allapotok: [...ujAllapotNevek],
    abc: [...dfa.abc],
    kezdoAllapot: ujKezdoAllapot,
    elfogadoAllapotok: ujElfogadoAllapotok,
    atmenetek: ujAtmenetek,
    allapotCsoportok,
  }
}

// Ez ad egy beépített mintaautomatát a második toolhoz.
export const mintaDfa = (): DFA => ({
  allapotok: ['A', 'B', 'C', 'D', 'E', 'F'],
  abc: ['0', '1'],
  kezdoAllapot: 'A',
  elfogadoAllapotok: ['C', 'D', 'E'],
  atmenetek: {
    A: { '0': 'B', '1': 'C' },
    B: { '0': 'A', '1': 'D' },
    C: { '0': 'E', '1': 'F' },
    D: { '0': 'E', '1': 'F' },
    E: { '0': 'E', '1': 'F' },
    F: { '0': 'F', '1': 'F' },
  },
})
