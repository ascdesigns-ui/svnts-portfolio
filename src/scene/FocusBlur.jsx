import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { BlendFunction, Effect, EffectAttribute } from 'postprocessing'
import * as THREE from 'three'
import { ROOM_W, ROOM_D } from '../data/rooms'

// When a room is selected, everything outside it on screen gets a light blur
// (and is dimmed a touch), so the selected room reads as in focus. The sharp
// area is the room's outline on screen, with a soft edge. Depth of field
// wouldn't work here: rooms side by side sit at about the same distance from
// the camera, so the neighbours would stay sharp.

const fragment = /* glsl */ `
uniform vec4 focusBox;   // sharp area in uv: min x, min y, max x, max y
uniform float strength;  // 0 = off, 1 = full
uniform float radius;    // blur radius in pixels at full strength
uniform float feather;   // soft edge width in pixels

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec2 c = (focusBox.xy + focusBox.zw) * 0.5;
  vec2 h = (focusBox.zw - focusBox.xy) * 0.5;
  vec2 outside = max(abs(uv - c) - h, 0.0) * resolution; // pixels past the box
  float m = smoothstep(0.0, feather, length(outside)) * strength;
  if (m < 0.002) { outputColor = inputColor; return; }

  // golden-angle disc of samples: smooth blur from few taps
  float r = radius * m;
  vec4 sum = inputColor;
  for (int i = 0; i < 24; i++) {
    float fi = float(i) + 0.5;
    float a = fi * 2.39996;
    vec2 o = vec2(cos(a), sin(a)) * sqrt(fi / 24.0) * r * texelSize;
    sum += texture2D(inputBuffer, uv + o);
  }
  vec4 blurred = sum / 25.0;
  outputColor = vec4(blurred.rgb * (1.0 - 0.18 * m), inputColor.a);
}
`

class FocusBlurEffect extends Effect {
  constructor() {
    super('FocusBlur', fragment, {
      blendFunction: BlendFunction.NORMAL,
      attributes: EffectAttribute.CONVOLUTION,
      uniforms: new Map([
        ['focusBox', new THREE.Uniform(new THREE.Vector4(0, 0, 1, 1))],
        ['strength', new THREE.Uniform(0)],
        ['radius', new THREE.Uniform(5)],
        ['feather', new THREE.Uniform(90)],
      ]),
    })
  }
}

// corners of a room's box (floor to wall top), relative to its center
const PAD = 0.2
const CORNERS = [-1, 1].flatMap((sx) =>
  [-1, 1].flatMap((sz) =>
    [0, 1.4].map((y) => new THREE.Vector3(sx * (ROOM_W / 2 + PAD), y, sz * (ROOM_D / 2 + PAD)))
  )
)

export function FocusBlur({ room, still }) {
  const effect = useMemo(() => new FocusBlurEffect(), [])
  const { camera } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  const level = useRef(0)
  const box = useRef(new THREE.Vector4(0, 0, 1, 1))
  const last = useRef(null)

  useFrame((_, dt) => {
    const on = room ? 1 : 0
    level.current = still ? on : THREE.MathUtils.damp(level.current, on, 5, dt)
    if (room) last.current = room
    const target = last.current
    if (target) {
      // the room's outline on screen, recomputed as the camera moves
      let x0 = 1, y0 = 1, x1 = 0, y1 = 0
      const [cx, , cz] = target.position
      for (const c of CORNERS) {
        v.set(cx + c.x, c.y, cz + c.z).project(camera)
        const u = v.x * 0.5 + 0.5
        const w = v.y * 0.5 + 0.5
        x0 = Math.min(x0, u); x1 = Math.max(x1, u)
        y0 = Math.min(y0, w); y1 = Math.max(y1, w)
      }
      box.current.set(x0, y0, x1, y1)
    }
    effect.uniforms.get('focusBox').value.copy(box.current)
    effect.uniforms.get('strength').value = level.current
  })

  return <primitive object={effect} dispose={null} />
}
