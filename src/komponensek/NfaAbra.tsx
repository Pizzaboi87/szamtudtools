import type { EdgeRender } from '../types'
import { GraphvizMegjelenito } from './GraphvizMegjelenito'

type NfaAbraTulajdonsagok = {
  allapotok: string[]
  kezdoAllapot: string
  elfogadoAllapotok: string[]
  elek: EdgeRender[]
  ariaLabel: string
  highlightedStates?: string[]
  highlightedEdges?: string[]
  traceStatus?: 'accepted' | 'rejected'
  baseOffsetY?: number
}

// Ez a segédfüggvény biztonságosan idézőjelezi a DOT azonosítókat.
const dotId = (value: string): string => {
  return `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`
}

// Ez a segédfüggvény biztonságosan idézőjelezi a DOT címkéket.
const dotLabel = (value: string): string => {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
}

// Ez a komponens NFA/ε-NFA DOT leírást készít, majd Graphviz-zel rendereli.
export function NfaAbra({
  allapotok,
  kezdoAllapot,
  elfogadoAllapotok,
  elek,
  ariaLabel,
  highlightedStates,
  highlightedEdges,
  traceStatus,
  baseOffsetY,
}: NfaAbraTulajdonsagok) {
  const elfogado = new Set(elfogadoAllapotok)
  const highlightedStateSet = new Set(highlightedStates ?? [])
  const highlightedEdgeSet = new Set(highlightedEdges ?? [])

  const nemElfogadoAllapotok = allapotok.filter((allapot) => !elfogado.has(allapot))

  const edgeHighlightColor = traceStatus === 'accepted' ? '#15803d' : traceStatus === 'rejected' ? '#b91c1c' : '#274C77'

  const edgeLines = elek
    .map((edge) => {
      const key = `${edge.source}=>${edge.target}`
      const highlighted = highlightedEdgeSet.has(key)
      const label = dotLabel(edge.labels.join(','))

      if (highlighted) {
        return `  ${dotId(edge.source)} -> ${dotId(edge.target)} [label="${label}", color="${edgeHighlightColor}", fontcolor="${edgeHighlightColor}", penwidth=2.4];`
      }

      return `  ${dotId(edge.source)} -> ${dotId(edge.target)} [label="${label}"];`
    })
    .join('\n')

  const highlightedNodeLines = allapotok
    .filter((allapot) => highlightedStateSet.has(allapot))
    .map((allapot) => {
      const color = traceStatus === 'accepted' ? '#15803d' : '#b91c1c'
      const fill = traceStatus === 'accepted' ? '#dcfce7' : '#fee2e2'
      return `  ${dotId(allapot)} [style="filled", fillcolor="${fill}", color="${color}", penwidth=2.2];`
    })
    .join('\n')

  const elfogadoSor = elfogadoAllapotok.length > 0 ? `  ${elfogadoAllapotok.map(dotId).join(' ')};` : ''
  const nemElfogadoSor = nemElfogadoAllapotok.length > 0 ? `  ${nemElfogadoAllapotok.map(dotId).join(' ')};` : ''

  const dot = `digraph NFA {
  graph [rankdir=LR, bgcolor="transparent", pad="0.25", nodesep="0.42", ranksep="0.55", fontnames="svg"];
  node [shape=circle, fontname="Helvetica", fontsize=12, color="#274C77", penwidth=1.7];
  edge [fontname="Helvetica", fontsize=8.5, color="#274C77", arrowsize=0.75, penwidth=1.35];

  entry [shape=point, width=0.05];
  entry -> ${dotId(kezdoAllapot)} [label="start", fontsize=8];

  node [shape=doublecircle];
${elfogadoSor}

  node [shape=circle];
${nemElfogadoSor}

${highlightedNodeLines}
${edgeLines}
}`

  return <GraphvizMegjelenito dot={dot} ariaLabel={ariaLabel} baseOffsetY={baseOffsetY} />
}
