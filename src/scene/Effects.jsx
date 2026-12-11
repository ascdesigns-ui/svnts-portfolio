import { EffectComposer, N8AO } from '@react-three/postprocessing'
import { FocusBlur } from './FocusBlur'

// Post-processing for the 3D scene. Kept in its own file and loaded after the
// building is already on screen (see Scene.jsx), since the effects library is
// about a third of the 3D download.
export default function Effects({ room, still }) {
  return (
    <EffectComposer multisampling={2}>
      {/* Soft ambient occlusion: gentle shading where walls meet floors and
          around furniture, which makes the model read as soft and solid. */}
      <N8AO aoRadius={1.2} distanceFalloff={0.8} intensity={2.2} color="#05070A" quality="low" halfRes />
      <FocusBlur room={room} still={still} />
    </EffectComposer>
  )
}
