import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { reducedMotion } from '../lib/motion'

const vertex = /* glsl */ `
  uniform float uTime; uniform float uScroll; uniform vec2 uMouse; uniform float uPixel;
  attribute float aSeed; attribute float aSize; attribute float aDepth;
  varying float vSeed; varying float vDepth;
  void main() {
    vec3 p = position;
    p.x += sin(uTime * 0.12 + aSeed * 6.2831) * 0.45;
    p.y += cos(uTime * 0.09 + aSeed * 3.1) * 0.35;
    // Scroll parallax: nearer dust moves faster, then wraps so the field never runs out.
    p.y = mod(p.y + uScroll * 0.0024 * (0.4 + aDepth) + 12.0, 24.0) - 12.0;
    p.xy += uMouse * (0.25 + aDepth * 0.55);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = aSize * uPixel * (34.0 / -mv.z);
    vSeed = aSeed; vDepth = aDepth;
  }`

const fragment = /* glsl */ `
  uniform float uTime; uniform vec3 uA; uniform vec3 uB; uniform float uAlpha;
  varying float vSeed; varying float vDepth;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float a = smoothstep(0.5, 0.0, d);
    a *= 0.55 + 0.45 * sin(uTime * 1.3 + vSeed * 40.0);
    vec3 c = mix(uB, uA, vSeed);
    gl_FragColor = vec4(c, a * uAlpha * (0.45 + vDepth * 0.55));
  }`

const rgb = (name: string) => {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim().split(/\s+/).map(Number)
  return new THREE.Color(v[0] / 255, v[1] / 255, v[2] / 255)
}

function Dust({ count, still }: { count: number; still: boolean }) {
  const mat = useRef<THREE.ShaderMaterial>(null)
  const mouse = useRef(new THREE.Vector2())
  const target = useRef(new THREE.Vector2())
  const scroll = useRef(window.scrollY)

  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry()
    const pos = new Float32Array(count * 3), seed = new Float32Array(count), size = new Float32Array(count), depth = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      const z = -10 + Math.random() * 13
      pos.set([(Math.random() - 0.5) * 36, (Math.random() - 0.5) * 24, z], i * 3)
      seed[i] = Math.random()
      depth[i] = (z + 10) / 13
      size[i] = 1.0 + Math.random() * Math.random() * 4.0
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 1))
    g.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    g.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1))
    return g
  }, [count])

  const uniforms = useMemo(() => ({
    uTime: { value: 0 }, uScroll: { value: window.scrollY }, uMouse: { value: new THREE.Vector2() },
    uPixel: { value: Math.min(devicePixelRatio, 1.5) }, uA: { value: rgb('--sky') }, uB: { value: rgb('--accent') },
    uAlpha: { value: document.documentElement.classList.contains('light') ? 0.55 : 0.9 },
  }), [])

  useEffect(() => {
    const move = (e: PointerEvent) => target.current.set((e.clientX / innerWidth - 0.5) * 1.2, -(e.clientY / innerHeight - 0.5) * 0.8)
    const theme = new MutationObserver(() => {
      uniforms.uA.value = rgb('--sky'); uniforms.uB.value = rgb('--accent')
      uniforms.uAlpha.value = document.documentElement.classList.contains('light') ? 0.55 : 0.9
    })
    window.addEventListener('pointermove', move, { passive: true })
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    return () => { window.removeEventListener('pointermove', move); theme.disconnect() }
  }, [])

  useFrame(({ clock }) => {
    if (!mat.current || still) return
    scroll.current += (window.scrollY - scroll.current) * 0.08
    mouse.current.lerp(target.current, 0.04)
    uniforms.uTime.value = clock.elapsedTime
    uniforms.uScroll.value = scroll.current
    uniforms.uMouse.value.copy(mouse.current)
  })

  return (
    <points geometry={geometry}>
      <shaderMaterial ref={mat} vertexShader={vertex} fragmentShader={fragment} uniforms={uniforms}
        transparent depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

/** Fixed full-screen dust field behind all content. Decorative, so hidden from assistive tech. */
export default function Backdrop() {
  const still = reducedMotion()
  const count = innerWidth < 768 ? 550 : 1500
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 10], fov: 60 }} frameloop={still ? 'demand' : 'always'} gl={{ alpha: true, antialias: false, powerPreference: 'low-power' }}>
        <Dust count={count} still={still} />
      </Canvas>
    </div>
  )
}
