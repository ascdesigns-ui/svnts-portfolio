import { createContext } from 'react'

// Each room hands its screens one shared material and glow (see Room.jsx),
// plus `level`, how lit they are right now (0 to 1). The screens are dark when
// the room is idle and light up teal on hover or selection.
export const ScreenContext = createContext(null)
