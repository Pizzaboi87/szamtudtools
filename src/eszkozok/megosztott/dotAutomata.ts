import type { Automaton } from '../../types'

export const DOT_FIX_FEJLEC = `digraph finite_state_machine {
    fontname="Helvetica,Arial,sans-serif"
    node [fontname="Helvetica,Arial,sans-serif"]
    edge [fontname="Helvetica,Arial,sans-serif"]
    rankdir=LR;`

// Ez a segédfüggvény egy DOT azonosítót megtisztít:
// - levágja a szóközt
// - leveszi a környező idézőjelet (ha van)
const tisztitottAzonosito = (nyers: string): string => {
  const trimmed = nyers.trim()

  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    return trimmed.slice(1, -1)
  }

  return trimmed
}

// Ez a segédfüggvény levágja a // kommentrészt,
// de csak idézőjelen kívül.
const kommentNelkul = (sor: string): string => {
  let idezojelben = false

  for (let i = 0; i < sor.length; i += 1) {
    const karakter = sor[i]

    if (karakter === '"') {
      idezojelben = !idezojelben
      continue
    }

    if (!idezojelben && karakter === '/' && sor[i + 1] === '/') {
      return sor.slice(0, i)
    }
  }

  return sor
}

// Ez a segédfüggvény feldarabolja a DOT törzset pontosvessző mentén,
// de vigyáz arra, hogy idézőjelen belül ne vágjon.
//
// Fontos: ha egy sor végéről lemarad a pontosvessző, azt is elfogadjuk.
// Ilyenkor sortörés mentén is külön utasításra bontunk.
const allitasok = (dotTorzs: string): string[] => {
  const tisztitottTorzs = dotTorzs
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((sor) => kommentNelkul(sor))
    .join('\n')

  const eredmeny: string[] = []
  let aktualis = ''
  let idezojelben = false

  for (const karakter of tisztitottTorzs) {
    if (karakter === '"') {
      idezojelben = !idezojelben
      aktualis += karakter
      continue
    }

    if ((karakter === ';' || karakter === '\n') && !idezojelben) {
      const trimmed = aktualis.trim()
      if (trimmed.length > 0) {
        eredmeny.push(trimmed)
      }
      aktualis = ''
      continue
    }

    aktualis += karakter
  }

  const maradek = aktualis.trim()
  if (maradek.length > 0) {
    eredmeny.push(maradek)
  }

  return eredmeny
}

// Ez a segédfüggvény kivágja a DOT kapcsos zárójelek közti részt.
const kapcsosTorzs = (teljesDot: string): string => {
  const elso = teljesDot.indexOf('{')
  const utolso = teljesDot.lastIndexOf('}')

  if (elso === -1 || utolso === -1 || utolso <= elso) {
    throw new Error('Hibás DOT formátum: hiányzó kapcsos zárójelek.')
  }

  return teljesDot.slice(elso + 1, utolso)
}

// Ez a függvény DOT törzset parse-ol DFA-vá.
//
// Fontos:
// - a fix fejrészt automatikusan hozzátesszük,
// - a felhasználó csak a törzset szerkeszti.
export const dotTorzsbolDfa = (dotTorzs: string): Automaton => {
  const teljesDot = `${DOT_FIX_FEJLEC}\n\n${dotTorzs}\n}`
  const torzs = kapcsosTorzs(teljesDot)
  const sorok = allitasok(torzs)

  const allapotok = new Set<string>()
  const elfogadoAllapotok = new Set<string>()
  const abc = new Set<string>()
  const atmenetek: Record<string, Record<string, string>> = {}

  let aktualisAlakzat = ''
  let kezdoAllapot = ''

  // Ez a belső segéd gondoskodik róla, hogy létezzen átmeneti sor az állapothoz.
  const sorBiztositasa = (allapot: string) => {
    if (!atmenetek[allapot]) {
      atmenetek[allapot] = {}
    }
  }

  for (const sor of sorok) {
    if (sor === '}' || sor.length === 0) {
      continue
    }

    const nodeAlakzat = sor.match(/^node\s*\[\s*shape\s*=\s*([a-zA-Z_]+)\s*\]$/)

    if (nodeAlakzat) {
      aktualisAlakzat = nodeAlakzat[1].toLowerCase()
      continue
    }

    const el = sor.match(/^(.+?)\s*->\s*(.+?)(?:\s*\[\s*label\s*=\s*"([^"]*)"\s*\])?$/)

    if (el) {
      const forras = tisztitottAzonosito(el[1])
      const cel = tisztitottAzonosito(el[2])
      const nyersCimke = el[3]

      if (forras === 'start' || forras === 'entry') {
        kezdoAllapot = cel
        allapotok.add(cel)
        sorBiztositasa(cel)
        continue
      }

      if (typeof nyersCimke !== 'string' || nyersCimke.trim().length === 0) {
        throw new Error(`Hiányzó élcímke: ${forras} -> ${cel}`)
      }

      const cimkek = nyersCimke
        .split(',')
        .map((elem) => elem.trim())
        .filter((elem) => elem.length > 0)

      if (cimkek.length === 0) {
        throw new Error(`Üres élcímke: ${forras} -> ${cel}`)
      }

      allapotok.add(forras)
      allapotok.add(cel)
      sorBiztositasa(forras)
      sorBiztositasa(cel)

      for (const cimke of cimkek) {
        abc.add(cimke)

        if (atmenetek[forras][cimke] && atmenetek[forras][cimke] !== cel) {
          throw new Error(`Nem determinisztikus átmenet: ${forras} --${cimke}--> több cél`) 
        }

        atmenetek[forras][cimke] = cel
      }

      continue
    }

    // Egyedi node-attribútum deklarációk (pl. entry [shape=point, width=0]).
    // Ezeket elfogadjuk, és a node-ot felvesszük, ha nem kezdőjelölő.
    const egyediNode = sor.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\[.*\]$/)
    if (egyediNode) {
      const allapot = tisztitottAzonosito(egyediNode[1])
      if (allapot !== 'start' && allapot !== 'entry' && allapot !== 'node' && allapot !== 'edge' && allapot !== 'graph') {
        allapotok.add(allapot)
        sorBiztositasa(allapot)
      }
      continue
    }

    if (sor.startsWith('fontname=') || sor.startsWith('rankdir=') || sor.startsWith('node [') || sor.startsWith('edge [')) {
      continue
    }

    if (aktualisAlakzat) {
      const azonositok = sor
        .split(/\s+/)
        .map((elem) => tisztitottAzonosito(elem))
        .filter((elem) => elem.length > 0)

      for (const allapot of azonositok) {
        if (allapot === 'start' || allapot === 'entry') {
          continue
        }

        allapotok.add(allapot)
        sorBiztositasa(allapot)

        if (aktualisAlakzat === 'doublecircle') {
          elfogadoAllapotok.add(allapot)
        }
      }
      continue
    }
  }

  if (!kezdoAllapot) {
    throw new Error('Hiányzik a kezdőállapot: kell egy "entry -> ..." vagy "start -> ..." él.')
  }

  const rendezettAllapotok = [...allapotok].sort((a, b) => a.localeCompare(b))
  const rendezettAbc = [...abc].sort((a, b) => a.localeCompare(b))

  for (const allapot of rendezettAllapotok) {
    sorBiztositasa(allapot)

    for (const jel of rendezettAbc) {
      if (!atmenetek[allapot][jel]) {
        throw new Error(`Hiányzó átmenet: ${allapot} --${jel}--> ?`)
      }
    }
  }

  return {
    states: rendezettAllapotok,
    alphabet: rendezettAbc,
    startState: kezdoAllapot,
    acceptingStates: [...elfogadoAllapotok].sort((a, b) => a.localeCompare(b)),
    transitions: atmenetek,
  }
}

// Ez a függvény egy DFA-t DOT törzzsé alakít.
// A fix fejrészt nem adja vissza, csak a szerkeszthető részt.
export const dfaBolDotTorzs = (dfa: Automaton): string => {
  const elfogadoHalmaz = new Set(dfa.acceptingStates)
  const nemElfogado = dfa.states.filter((allapot) => !elfogadoHalmaz.has(allapot))

  const sorok: string[] = []
  sorok.push('entry [shape=point, width=0]')

  sorok.push('node [shape = doublecircle]')
  sorok.push(dfa.acceptingStates.length > 0 ? `${dfa.acceptingStates.join(' ')}` : '')

  sorok.push('node [shape = circle]')
  sorok.push(nemElfogado.length > 0 ? `${nemElfogado.join(' ')}` : '')

  sorok.push(`entry -> ${dfa.startState} [label="start"]`)

  for (const forras of dfa.states) {
    for (const jel of dfa.alphabet) {
      const cel = dfa.transitions[forras][jel]
      sorok.push(`${forras} -> ${cel} [label="${jel}"]`)
    }
  }

  return sorok.filter((sor) => sor.trim().length > 0).map((sor) => `    ${sor};`).join('\n')
}
