import { useEffect, useRef, useMemo } from 'react'

// ── Deep Glow (nebula CSS layer) ─────────────────────────────
function DeepGlow() {
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
      background: `
        radial-gradient(ellipse 80% 60% at 20% 30%, rgba(139,92,246,.10) 0%, transparent 60%),
        radial-gradient(ellipse 60% 80% at 80% 70%, rgba(6,182,212,.08) 0%, transparent 60%),
        radial-gradient(ellipse 50% 50% at 50% 50%, rgba(236,72,153,.05) 0%, transparent 70%),
        radial-gradient(ellipse 100% 100% at 50% 50%, rgba(4,5,10,1) 0%, rgba(4,5,10,1) 100%)
      `,
    }} />
  )
}

// ── Stellar Wind ─────────────────────────────────────────────
const STAR_COUNT = 220
function useStellarWind(canvasRef, mouseRef) {
  const starsRef = useRef([])
  const rafRef   = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let W, H

    const resize = () => {
      W = canvas.width  = window.innerWidth
      H = canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    // Init stars
    starsRef.current = Array.from({ length: STAR_COUNT }, () => newStar(W, H))

    function newStar(W, H) {
      const angle = Math.random() * Math.PI * 2
      const dist  = Math.random() * Math.min(W, H) * 0.06
      return {
        x:     W / 2 + Math.cos(angle) * dist,
        y:     H / 2 + Math.sin(angle) * dist,
        angle,
        speed: 0.3 + Math.random() * 1.2,
        size:  0.5 + Math.random() * 1.5,
        alpha: 0,
        life:  0,
        maxLife: 80 + Math.random() * 120,
        color: ['#93c5fd','#c4b5fd','#ffffff','#67e8f9'][Math.floor(Math.random()*4)],
        trail: [],
      }
    }

    function draw() {
      ctx.fillStyle = 'rgba(4,5,10,0.18)'
      ctx.fillRect(0, 0, W, H)

      const mx = mouseRef.current.x
      const my = mouseRef.current.y
      const dx = mx - W/2
      const dy = my - H/2
      const dist = Math.sqrt(dx*dx + dy*dy)
      const speedMult = 1 + (dist / (Math.max(W,H)/2)) * 1.8

      for (const s of starsRef.current) {
        s.life++
        s.alpha = s.life < 10
          ? s.life / 10
          : s.life > s.maxLife - 20
          ? (s.maxLife - s.life) / 20
          : 1

        const spd = s.speed * speedMult
        s.trail.push({ x: s.x, y: s.y })
        if (s.trail.length > 14) s.trail.shift()

        s.x += Math.cos(s.angle) * spd
        s.y += Math.sin(s.angle) * spd

        // Draw trail
        if (s.trail.length > 1) {
          ctx.beginPath()
          ctx.moveTo(s.trail[0].x, s.trail[0].y)
          for (let i = 1; i < s.trail.length; i++) {
            ctx.lineTo(s.trail[i].x, s.trail[i].y)
          }
          ctx.strokeStyle = s.color
          ctx.globalAlpha = s.alpha * 0.5
          ctx.lineWidth = s.size * 0.6
          ctx.stroke()
        }

        // Draw star dot
        ctx.beginPath()
        ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2)
        ctx.fillStyle = s.color
        ctx.globalAlpha = s.alpha
        ctx.fill()
        ctx.globalAlpha = 1

        if (s.life >= s.maxLife || s.x < 0 || s.x > W || s.y < 0 || s.y > H) {
          Object.assign(s, newStar(W, H))
        }
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [])
}

// ── Quantum Particles ─────────────────────────────────────────
const PARTICLE_COUNT = 65
function useQuantumParticles(canvasRef, mouseRef) {
  const rafRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let W, H

    const resize = () => {
      W = canvas.width  = window.innerWidth
      H = canvas.height = window.innerHeight
    }
    resize()
    window.addEventListener('resize', resize)

    const neonColors = [
      '#3b82f6','#8b5cf6','#06b6d4','#ec4899','#10b981','#f59e0b',
    ]

    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x:  Math.random() * W,
      y:  Math.random() * H,
      vx: (Math.random() - 0.5) * 0.6,
      vy: (Math.random() - 0.5) * 0.6,
      r:  1 + Math.random() * 2.5,
      color: neonColors[Math.floor(Math.random() * neonColors.length)],
    }))

    const CONNECTION_DIST = 130

    function draw() {
      ctx.clearRect(0, 0, W, H)

      for (const p of particles) {
        p.x += p.vx
        p.y += p.vy
        if (p.x < 0 || p.x > W) p.vx *= -1
        if (p.y < 0 || p.y > H) p.vy *= -1

        // Mouse repulsion
        const mx = mouseRef.current.x
        const my = mouseRef.current.y
        const dxm = p.x - mx
        const dym = p.y - my
        const dm  = Math.sqrt(dxm*dxm + dym*dym)
        if (dm < 80) {
          p.vx += (dxm / dm) * 0.04
          p.vy += (dym / dm) * 0.04
        }
        // Dampen
        p.vx *= 0.999
        p.vy *= 0.999
      }

      // Draw connections
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const a = particles[i], b = particles[j]
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d  = Math.sqrt(dx*dx + dy*dy)
          if (d < CONNECTION_DIST) {
            const alpha = (1 - d / CONNECTION_DIST) * 0.55
            const grad = ctx.createLinearGradient(a.x, a.y, b.x, b.y)
            grad.addColorStop(0, a.color)
            grad.addColorStop(1, b.color)
            ctx.beginPath()
            ctx.moveTo(a.x, a.y)
            ctx.lineTo(b.x, b.y)
            ctx.strokeStyle = grad
            ctx.globalAlpha = alpha
            ctx.lineWidth = 0.8
            ctx.stroke()
            ctx.globalAlpha = 1
          }
        }
      }

      // Draw particles
      for (const p of particles) {
        ctx.beginPath()
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
        ctx.fillStyle = p.color
        ctx.shadowBlur = 8
        ctx.shadowColor = p.color
        ctx.fill()
        ctx.shadowBlur = 0
      }

      rafRef.current = requestAnimationFrame(draw)
    }

    draw()
    return () => {
      cancelAnimationFrame(rafRef.current)
      window.removeEventListener('resize', resize)
    }
  }, [])
}

// ── Main Component ────────────────────────────────────────────
export default function AnimatedBackground() {
  const stellarRef  = useRef(null)
  const quantumRef  = useRef(null)
  const mouseRef    = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 })

  useEffect(() => {
    const onMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY }
    }
    window.addEventListener('mousemove', onMove)
    return () => window.removeEventListener('mousemove', onMove)
  }, [])

  useStellarWind(stellarRef, mouseRef)
  useQuantumParticles(quantumRef, mouseRef)

  const canvasStyle = {
    position: 'fixed', inset: 0,
    width: '100%', height: '100%',
    pointerEvents: 'none',
  }

  return (
    <>
      <DeepGlow />
      <canvas ref={stellarRef}  style={{ ...canvasStyle, zIndex: 1, opacity: 0.7 }} />
      <canvas ref={quantumRef}  style={{ ...canvasStyle, zIndex: 2, opacity: 0.5 }} />
    </>
  )
}
