import { enfaEllenorzese, enfaNormalizalasa, type ENFA } from './logika'
import { DOT_FIX_FEJLEC } from '../megosztott/dotAutomata'

const EPSILON = 'ε'

// Ez a segédfüggvény levágja a felesleges szóközöket,
// és leveszi a környező idézőjeleket.
const tisztitott = (nyers: string): string => {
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

// Ez a segédfüggvény pontosvessző mentén felvágja a DOT törzset,
// de idézőjeles szövegben nem vág.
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

// Ez a segédfüggvény visszaadja a kapcsos zárójelek közti részt.
const kapcsosTorzs = (teljesDot: string): string => {
  const elso = teljesDot.indexOf('{')
  const utolso = teljesDot.lastIndexOf('}')

  if (elso === -1 || utolso === -1 || utolso <= elso) {
    throw new Error('Hibás DOT formátum: hiányzó kapcsos zárójelek.')
  }

  return teljesDot.slice(elso + 1, utolso)
}

// Ez a függvény DOT törzsből ε-NFA-t épít.
export const dotTorzsbolENfa = (dotTorzs: string): ENFA => {
  const teljesDot = `${DOT_FIX_FEJLEC}\n\n${dotTorzs}\n}`
  const sorok = allitasok(kapcsosTorzs(teljesDot))

  const allapotok = new Set<string>()
  const abc = new Set<string>()
  const elfogadoAllapotok = new Set<string>()
  const atmenetek: Record<string, Record<string, string[]>> = {}

  let kezdoAllapot = ''
  let aktualisAlakzat = ''

  const sorBiztositasa = (allapot: string) => {
    if (!atmenetek[allapot]) {
      atmenetek[allapot] = {}
    }
  }

  for (const sor of sorok) {
    const alakzat = sor.match(/^node\s*\[\s*shape\s*=\s*([a-zA-Z_]+)\s*\]$/)

    if (alakzat) {
      aktualisAlakzat = alakzat[1].toLowerCase()
      continue
    }

    const el = sor.match(/^(.+?)\s*->\s*(.+?)(?:\s*\[\s*label\s*=\s*"([^"]*)"\s*\])?$/)

    if (el) {
      const forras = tisztitott(el[1])
      const cel = tisztitott(el[2])
      const nyersLabel = el[3]

      if (forras === 'start' || forras === 'entry') {
        kezdoAllapot = cel
        allapotok.add(cel)
        sorBiztositasa(cel)
        continue
      }

      if (typeof nyersLabel !== 'string' || nyersLabel.trim().length === 0) {
        throw new Error(`Hiányzó élcímke: ${forras} -> ${cel}`)
      }

      const cimkek = nyersLabel
        .split(',')
        .map((cimke) => cimke.trim())
        .filter((cimke) => cimke.length > 0)

      if (cimkek.length === 0) {
        throw new Error(`Üres élcímke: ${forras} -> ${cel}`)
      }

      allapotok.add(forras)
      allapotok.add(cel)
      sorBiztositasa(forras)
      sorBiztositasa(cel)

      for (const cimke of cimkek) {
        const lower = cimke.toLowerCase()
        const normalizaltCimke =
          lower === 'eps' || lower === 'epsilon' || lower === '&epsilon;' || lower === '&#949;' ? EPSILON : cimke

        if (!atmenetek[forras][normalizaltCimke]) {
          atmenetek[forras][normalizaltCimke] = []
        }

        atmenetek[forras][normalizaltCimke].push(cel)

        if (normalizaltCimke !== EPSILON) {
          abc.add(normalizaltCimke)
        }
      }

      continue
    }

    // Egyedi node-attribútum deklarációk (pl. entry [shape=point, width=0]).
    const egyediNode = sor.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\[.*\]$/)
    if (egyediNode) {
      const allapot = tisztitott(egyediNode[1])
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
      const list = sor
        .split(/\s+/)
        .map((elem) => tisztitott(elem))
        .filter((elem) => elem.length > 0)

      for (const allapot of list) {
        if (allapot === 'start' || allapot === 'entry') {
          continue
        }

        allapotok.add(allapot)
        sorBiztositasa(allapot)

        if (aktualisAlakzat === 'doublecircle') {
          elfogadoAllapotok.add(allapot)
        }
      }
    }
  }

  if (!kezdoAllapot) {
    throw new Error('Hiányzik a kezdőállapot: kell egy "entry -> ..." vagy "start -> ..." él.')
  }

  const rendezettAllapotok = [...allapotok].sort((a, b) => a.localeCompare(b))
  const rendezettAbc = [...abc].sort((a, b) => a.localeCompare(b))

  const nfa: ENFA = {
    allapotok: rendezettAllapotok,
    abc: rendezettAbc,
    kezdoAllapot,
    elfogadoAllapotok: [...elfogadoAllapotok].sort((a, b) => a.localeCompare(b)),
    atmenetek,
  }

  const normalizalt = enfaNormalizalasa(nfa)
  enfaEllenorzese(normalizalt)
  return normalizalt
}

// Ez a függvény ε-NFA-ból DOT törzset épít.
export const enfaBolDotTorzs = (nfa: ENFA): string => {
  const elfogadoHalmaz = new Set(nfa.elfogadoAllapotok)
  const nemElfogado = nfa.allapotok.filter((allapot) => !elfogadoHalmaz.has(allapot))

  const sorok: string[] = []
  sorok.push('entry [shape=point, width=0]')
  sorok.push('node [shape = doublecircle]')
  sorok.push(nfa.elfogadoAllapotok.length > 0 ? `${nfa.elfogadoAllapotok.join(' ')}` : '')
  sorok.push('node [shape = circle]')
  sorok.push(nemElfogado.length > 0 ? `${nemElfogado.join(' ')}` : '')
  sorok.push(`entry -> ${nfa.kezdoAllapot} [label="start"]`)

  for (const forras of nfa.allapotok) {
    const sor = nfa.atmenetek[forras] ?? {}

    for (const [jel, celok] of Object.entries(sor)) {
      const cimke = jel === EPSILON ? EPSILON : jel

      for (const cel of celok) {
        sorok.push(`${forras} -> ${cel} [label="${cimke}"]`)
      }
    }
  }

  return sorok
    .filter((sor) => sor.trim().length > 0)
    .map((sor) => `    ${sor};`)
    .join('\n')
}
