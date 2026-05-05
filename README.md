# SzámTudTools

A **SzámTudTools** egy webalkalmazás, amely a Szegedi Tudományegyetem **Számítástudomány** kurzusához készült.
A cél az automataelméleti feladatok számolásának, ellenőrzésének és vizualizációjának támogatása.

## Tartalom

- [Projektkontextus](#projektkontextus)
- [Fő funkciók](#fő-funkciók)
- [Eszközök működési logikája](#eszközök-működési-logikája)
- [Technológiai stack](#technológiai-stack)
- [Projektstruktúra](#projektstruktúra)
- [Telepítés és futtatás](#telepítés-és-futtatás)
- [Használati útmutató](#használati-útmutató)
- [DOT bemenet röviden](#dot-bemenet-röviden)
- [Fejlesztői megjegyzések](#fejlesztői-megjegyzések)
- [Készítő](#készítő)

## Projektkontextus

A projekt egy kurzusfeladat megvalósítása, amely az alábbi témákat fedi le:

- determinisztikus és nemdeterminisztikus automaták kezelése,
- automataműveletek számítása,
- algoritmusok lépésenkénti követhetősége,
- DOT alapú vizuális reprezentáció.

## Fő funkciók

### 1) n-nel oszthatóság DFA

- Paraméterezhető automataépítés (`n`: osztó, `m`: számrendszer alapja)
- Tesztszó-kiértékelés
- Állapotgráf és átmeneti tábla megjelenítés

### 2) DFA minimalizáló

- DOT törzsből DFA beolvasás
- Bemeneti automata ellenőrzése
- Minimalizálási lépések és végső eredmény

### 3) ε-mentesítés NFA

- ε-NFA beolvasás
- ε-zárások számítása
- ε-mentes NFA előállítása

### 4) Nyelvi műveletek

- Unió, metszet, komplementer
- Konkatenáció (ε-NFA eredménnyel)
- Eredmény automata vizualizáció

## Eszközök működési logikája

### n-nel oszthatóság DFA

Az algoritmus maradékosztály-alapú konstrukciót használ.

- Állapotok: `q0..q(n-1)`, ahol `qi` jelentése az aktuális maradék `i` modulo `n`.
- Ábécé: az `m`-es számrendszer számjegyei (`0..9`, majd `A..Z` szükség szerint).
- Átmenet számítása:
  - ha a jelenlegi maradék `r`, és beolvasott számjegy `d`, akkor
  - új maradék: `(r * m + d) mod n`.
- Kezdőállapot: `q0`.
- Elfogadóállapot: `q0` (az oszthatóság feltétele a 0 maradék).

A tesztszó kiértékelése ugyanezzel a maradékfrissítéssel történik karakterenként.

### DFA minimalizáló

A minimalizálás partíció-finomítási elven működik.

1. **Szerkezeti ellenőrzés**

- kezdő- és elfogadó állapotok létezése,
- teljes átmeneti függvény ellenőrzése,
- ismeretlen állapot- vagy jelkulcsok kiszűrése.

2. **Nem elérhető állapotok eltávolítása**

- kezdőállapotból szélességi bejárással elérhető állapothalmaz képzése,
- csak elérhető állapotok megtartása.

3. **Kezdő partíció felállítása**

- elfogadó és nem elfogadó állapotok külön csoportban.

4. **Iteratív finomítás**

- minden állapothoz aláírás készül:
  - az egyes bemeneti jelek mentén elért célállapotok mely partíciókba esnek,
- azonos aláírású állapotok maradnak együtt,
- eltérő aláírás esetén a csoport felbomlik.

5. **Leállási feltétel**

- amikor két egymást követő partíciórendszer azonos.

6. **Új minimális DFA építése**

- minden végső partíció egy új állapot,
- átmenetek reprezentáns állapot alapján,
- új kezdő- és elfogadóállapotok partíciótagság alapján.

### ε-mentesítés NFA

Az ε-mentesítés az ε-zárások felhasználásával történik.

1. **Normalizálás és ellenőrzés**

- epsilon jelölések egységesítése (`ε`, `eps`, `epsilon` -> `ε`),
- állapotok, jelek és célállapotok konzisztenciaellenőrzése.

2. **ε-zárások számítása**

- minden állapothoz BFS alapon: mely állapotok érhetők el csak ε-éleken.

3. **Új (nem-ε) átmenetek képzése**

- adott állapot `q` és jel `a` esetén:
  - bejárás `q` ε-zárásán,
  - onnan `a` jelű átmenetek követése,
  - elért állapotok ε-zárásának uniója adja az új célhalmazt.

4. **Új elfogadóállapotok**

- egy állapot elfogadó az új automatában, ha ε-zárásában szerepel eredeti elfogadóállapot.

### Nyelvi műveletek

A nyelvi műveletek DFA bemeneteken dolgoznak. Ahol szükséges, az alkalmazás a hiányzó átmeneteket csapdaállapottal pótolja.

#### Unió és metszet

Szorzat-konstrukcióval készülnek.

- Közös ábécé: a két automata ábécéjének uniója.
- Teljessé tétel: a hiányzó átmeneteket csapdaállapot pótolja.
- Szorzatállapot: `A|B` formában.
- Átmenetek: komponensenkénti léptetéssel.
- Elfogadás:
  - unió: legalább az egyik komponens elfogadó,
  - metszet: mindkét komponens elfogadó.

#### Komplementer

- Először teljessé tétel csapdaállapottal.
- Ezután az elfogadó és nem elfogadó állapothalmaz felcserélése.

#### Konkatenáció

- A két DFA-ból prefixelt állapotterű ε-NFA készül (`A:` és `B:` előtagok).
- Az eredeti DFA átmenetek 1 elemű célhalmazokként kerülnek be.
- Minden `A` elfogadóállapotból ε-él indul `B` kezdőállapotába.
- Kezdőállapot: `A` kezdőállapota, elfogadóállapotok: `B` elfogadóállapotai.

## Technológiai stack

- **Frontend:** React
- **Nyelv:** TypeScript
- **Build eszköz:** Vite
- **Gráf renderelés:** `@viz-js/viz` (Graphviz a böngészőben)
- **Animáció:** `motion`

## Projektstruktúra

```text
src/
  komponensek/               # Újrafelhasználható UI elemek (ábra, táblázat, stb.)
  eszkozok/
    home/                    # Főoldal
    oszthatosag/             # n-nel oszthatóság DFA
    minimalizalo/            # DFA minimalizálás
    epsilon-mentesites/      # ε-mentesítés
    nyelvi-muveletek/        # Unió, metszet, komplementer, konkatenáció
    megosztott/              # Közös logika (pl. DOT feldolgozás)
  App.tsx
  App.css
  main.tsx
  types.ts
```

## Telepítés és futtatás

### Előfeltételek

- Node.js 20+
- npm 10+

### Függőségek telepítése

```bash
npm install
```

### Fejlesztői mód

```bash
npm run dev
```

### Build

```bash
npm run build
```

### Előnézet (build után)

```bash
npm run preview
```

## Használati útmutató

1. A bal oldali menüben kiválasztható a kívánt eszköz.
2. A DOT-alapú nézeteknél a szerkeszthető DOT törzs módosítható.
3. A számítás gomb futtatja az ellenőrzést és az algoritmust.
4. Az eredmény táblázatban és állapotgráfban jelenik meg.

## DOT bemenet röviden

A felület nem teljes DOT fájlt vár, hanem csak a gráfleírás törzsét. A fix `digraph` fejlécet és a közös beállításokat az alkalmazás kezeli.
Támogatott kényelmi esetek:

- sorvégi kommentek (`// ...`) kezelése idézőjelen kívül,
- bizonyos hiányzó pontosvesszők tolerálása,
- ε jelölések normalizálása az ε-NFA feldolgozásban.

## Fejlesztői megjegyzések

- A logikai réteg (`logika.ts`) és a felület (`felulet.tsx`) szétválasztott.
- A beolvasási/parse réteg külön fájlokban van (`beolvasas.ts`).

## Készítő

**Weiser Péter**  
Neptun-kód: **KGJDBC**
