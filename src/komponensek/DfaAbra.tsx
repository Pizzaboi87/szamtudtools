import { elListaKeszites } from '../eszkozok/oszthatosag/logika'
import type { Automaton } from '../types'
import { GraphvizMegjelenito } from './GraphvizMegjelenito'

// Ez a segédfüggvény biztonságosan idézőjelezi a DOT azonosítókat.
const dotId = (value: string): string => {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

// Ez a segédfüggvény biztonságosan idézőjelezi a DOT címkéket.
const dotLabel = (value: string): string => {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

// Ez a komponens DFA-ból DOT leírást készít, majd Graphviz-zel rendereli.
export function DfaAbra({ automaton }: { automaton: Automaton }) {
  const edges = elListaKeszites(automaton)
  const elfogado = new Set(automaton.acceptingStates)

  const nemElfogadoAllapotok = automaton.states.filter((allapot) => !elfogado.has(allapot))

  const edgeLines = edges
    .map((edge) => {
      const label = dotLabel(edge.labels.join(','))
      return `  ${dotId(edge.source)} -> ${dotId(edge.target)} [label="${label}"];`
    })
    .join('\n')

  // Az elfogadó állapotokat külön, explicit attribútummal írjuk ki,
  // hogy mindig egyértelműen dupla kör jelenjen meg.
  const elfogadoSorok = automaton.acceptingStates
    .map((allapot) => `  ${dotId(allapot)} [shape=circle, peripheries=2];`)
    .join('\n')

  // A nem elfogadó állapotokra explicit egykörös jelölést adunk.
  const nemElfogadoSorok = nemElfogadoAllapotok
    .map((allapot) => `  ${dotId(allapot)} [shape=circle, peripheries=1];`)
    .join('\n')

  const dot = `digraph DFA {
  graph [rankdir=LR, bgcolor="transparent", pad="0.25", nodesep="0.42", ranksep="0.55", fontnames="svg"];
  node [shape=circle, fontname="Helvetica", fontsize=12, color="#274C77", penwidth=1.7];
  edge [fontname="Helvetica", fontsize=8.5, color="#274C77", arrowsize=0.75, penwidth=1.35];

  entry [shape=point, width=0.05];
  entry -> ${dotId(automaton.startState)} [label="start", fontsize=8];

${elfogadoSorok}
${nemElfogadoSorok}

${edgeLines}
}`

  return <GraphvizMegjelenito dot={dot} ariaLabel="DFA vizualizáció" />
}
