import { parameterekEllenorzese } from './logika'

// A beviteli mezők validálása az oszthatósági toolhoz.
export const oszthatosagiParameterekParseolasa = (nInput: string, mInput: string) => {
  return parameterekEllenorzese(nInput, mInput)
}
