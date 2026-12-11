import{r as e}from"./rolldown-runtime-BLXQ4ufn.js";import{a as t,i as n,n as r,r as i,t as a}from"./postfx-DnRYiOYl.js";import{n as o,t as s}from"./jsx-runtime-Dxqb9Yqe.js";import{R as c,ft as l,ot as u,pt as d}from"./three-dPTVxgsG.js";import{i as f,r as p}from"./r3f-BCNLVfGD.js";import"./index-DWisoRtt.js";var m=e(o(),1),h=s(),g=`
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
`,_=class extends n{constructor(){super(`FocusBlur`,g,{blendFunction:i.NORMAL,attributes:t.CONVOLUTION,uniforms:new Map([[`focusBox`,new u(new d(0,0,1,1))],[`strength`,new u(0)],[`radius`,new u(5)],[`feather`,new u(90)]])})}},v=.2,y=[-1,1].flatMap(e=>[-1,1].flatMap(t=>[0,1.4].map(n=>new l(e*(3.5+v),n,t*(2.5+v)))));function b({room:e,still:t}){let n=(0,m.useMemo)(()=>new _,[]),{camera:r}=f(),i=(0,m.useMemo)(()=>new l,[]),a=(0,m.useRef)(0),o=(0,m.useRef)(new d(0,0,1,1)),s=(0,m.useRef)(null);return p((l,u)=>{let d=+!!e;a.current=t?d:c.damp(a.current,d,5,u),e&&(s.current=e);let f=s.current;if(f){let e=1,t=1,n=0,a=0,[s,,c]=f.position;for(let o of y){i.set(s+o.x,o.y,c+o.z).project(r);let l=i.x*.5+.5,u=i.y*.5+.5;e=Math.min(e,l),n=Math.max(n,l),t=Math.min(t,u),a=Math.max(a,u)}o.current.set(e,t,n,a)}n.uniforms.get(`focusBox`).value.copy(o.current),n.uniforms.get(`strength`).value=a.current}),(0,h.jsx)(`primitive`,{object:n,dispose:null})}function x({room:e,still:t}){return(0,h.jsxs)(a,{multisampling:2,children:[(0,h.jsx)(r,{aoRadius:1.2,distanceFalloff:.8,intensity:2.2,color:`#05070A`,quality:`low`,halfRes:!0}),(0,h.jsx)(b,{room:e,still:t})]})}export{x as default};