export type ToolId = 'home' | 'divisibility' | 'minimizer' | 'epsilon-elimination' | 'language-operations'

export type Automaton = {
  states: string[]
  alphabet: string[]
  startState: string
  acceptingStates: string[]
  transitions: Record<string, Record<string, string>>
}

export type NodePoint = {
  x: number
  y: number
}

export type EdgeRender = {
  source: string
  target: string
  labels: string[]
}
