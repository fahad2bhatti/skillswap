import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

/**
 * The landing hero's 3D centerpiece: two metallic rings linked like the logo,
 * a wireframe cage, a gyroscope ring and 140 floating nodes, lit by an orbiting
 * key light and a rim light. Three.js loads only here (its own chunk), the
 * loop pauses when the canvas is off screen or the tab is hidden, and with
 * prefers-reduced-motion it draws one still frame.
 */
export function SwapKnot({ className, pointerRef }: { className?: string; pointerRef?: { current: { x: number; y: number } } }) {
  const host = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let disposed = false
    let cleanup = () => {}

    Promise.all([import('three'), import('three/examples/jsm/environments/RoomEnvironment.js')]).then(([THREE, { RoomEnvironment }]) => {
      if (disposed) return
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches

      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' })
      } catch {
        return // No WebGL: the panel just shows the preview cards.
      }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
      renderer.outputColorSpace = THREE.SRGBColorSpace
      renderer.toneMapping = THREE.ACESFilmicToneMapping
      el.appendChild(renderer.domElement)
      renderer.domElement.setAttribute('aria-hidden', 'true')

      const scene = new THREE.Scene()
      // A soft studio environment so the metal has something to reflect.
      const pmrem = new THREE.PMREMGenerator(renderer)
      const envTexture = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
      scene.environment = envTexture
      pmrem.dispose()
      const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100)
      camera.position.set(0, 0, 9)

      const group = new THREE.Group()
      scene.add(group)

      // Two linked rings: cyan and violet, like the two loops of the logo.
      const ringGeo = new THREE.TorusGeometry(1.35, 0.34, 64, 160)
      const cyan = new THREE.MeshStandardMaterial({ color: '#2CC8EA', metalness: 0.85, roughness: 0.24, envMapIntensity: 1.1 })
      const violet = new THREE.MeshStandardMaterial({ color: '#8A63F0', metalness: 0.85, roughness: 0.24, envMapIntensity: 1.1 })
      const ringA = new THREE.Mesh(ringGeo, cyan)
      const ringB = new THREE.Mesh(ringGeo, violet)
      ringA.position.x = -0.75
      ringB.position.x = 0.75
      ringA.rotation.y = 0.5
      ringB.rotation.y = Math.PI / 2 + 0.5
      group.add(ringA, ringB)

      // Thin coral knot threading through both, the "swap".
      const knot = new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.62, 0.07, 200, 16, 2, 3),
        new THREE.MeshStandardMaterial({ color: '#FF8A7A', metalness: 0.6, roughness: 0.3, envMapIntensity: 1 }),
      )
      group.add(knot)

      // Wireframe geodesic cage and a gyroscope ring for depth.
      const cage = new THREE.LineSegments(
        new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(3.1, 1)),
        new THREE.LineBasicMaterial({ color: '#0E7490', transparent: true, opacity: 0.12 }),
      )
      scene.add(cage)
      const gyro = new THREE.Mesh(
        new THREE.TorusGeometry(2.7, 0.012, 8, 200),
        new THREE.MeshBasicMaterial({ color: '#0E7490', transparent: true, opacity: 0.35 }),
      )
      gyro.rotation.x = Math.PI / 2.4
      scene.add(gyro)

      // 140 floating nodes.
      const positions = new Float32Array(140 * 3)
      for (let i = 0; i < 140; i++) {
        const r = 3 + Math.random() * 1.6
        const t = Math.random() * Math.PI * 2
        const p = Math.acos(2 * Math.random() - 1)
        positions.set([r * Math.sin(p) * Math.cos(t), r * Math.sin(p) * Math.sin(t), r * Math.cos(p)], i * 3)
      }
      const nodesGeo = new THREE.BufferGeometry()
      nodesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      const nodes = new THREE.Points(nodesGeo, new THREE.PointsMaterial({ color: '#0E7490', size: 0.045, transparent: true, opacity: 0.55 }))
      scene.add(nodes)

      // Three-point lighting: ambient, orbiting warm key, cool rim.
      scene.add(new THREE.AmbientLight('#ffffff', 0.55))
      const key = new THREE.PointLight('#FFD9A0', 60, 30)
      scene.add(key)
      const rim = new THREE.DirectionalLight('#9FE7FF', 1.4)
      rim.position.set(-4, 3, -5)
      scene.add(rim)
      const fill = new THREE.DirectionalLight('#ffffff', 0.8)
      fill.position.set(3, -2, 6)
      scene.add(fill)

      const resize = () => {
        const w = el.clientWidth
        const h = el.clientHeight
        renderer.setSize(w, h, false)
        renderer.domElement.style.width = '100%'
        renderer.domElement.style.height = '100%'
        camera.aspect = w / Math.max(h, 1)
        camera.position.z = camera.aspect < 0.9 ? 11 : 9
        camera.updateProjectionMatrix()
      }
      const ro = new ResizeObserver(resize)
      ro.observe(el)
      resize()

      let visible = true
      const io = new IntersectionObserver(([entry]) => {
        visible = Boolean(entry?.isIntersecting)
        if (visible && !raf && !reduced) raf = requestAnimationFrame(loop)
      })
      io.observe(el)

      const t0 = performance.now()
      let raf = 0
      const draw = (t: number) => {
        const { x, y } = pointerRef?.current ?? { x: 0, y: 0 }
        group.rotation.y = t * 0.35 + x * 0.5
        group.rotation.x = Math.sin(t * 0.4) * 0.25 + y * 0.35
        knot.rotation.z = t * 0.6
        cage.rotation.y = -t * 0.05
        gyro.rotation.z = t * 0.2
        nodes.rotation.y = t * 0.03
        key.position.set(Math.cos(t * 0.7) * 5, 2.5, Math.sin(t * 0.7) * 5)
        renderer.render(scene, camera)
      }
      const loop = () => {
        raf = 0
        if (!visible || document.hidden) return
        draw((performance.now() - t0) / 1000)
        raf = requestAnimationFrame(loop)
      }
      const onVisibility = () => {
        if (!document.hidden && visible && !raf && !reduced) raf = requestAnimationFrame(loop)
      }
      document.addEventListener('visibilitychange', onVisibility)

      if (reduced) draw(0.8)
      else raf = requestAnimationFrame(loop)

      cleanup = () => {
        cancelAnimationFrame(raf)
        ro.disconnect()
        io.disconnect()
        document.removeEventListener('visibilitychange', onVisibility)
        scene.traverse((obj) => {
          const mesh = obj as { geometry?: { dispose(): void }; material?: { dispose(): void } }
          mesh.geometry?.dispose()
          mesh.material?.dispose()
        })
        envTexture.dispose()
        renderer.dispose()
        renderer.domElement.remove()
      }
    })

    return () => {
      disposed = true
      cleanup()
    }
    // pointerRef is a stable ref object; reading .current each frame is the point.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div ref={host} className={cn('pointer-events-none', className)} />
}
