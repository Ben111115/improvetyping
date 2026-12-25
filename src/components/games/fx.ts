// A small canvas effects layer for the games: particle bursts, shockwave
// rings, tracer beams and a field of falling rain streaks. One rAF loop draws
// everything; when nothing is alive and the rain is off, the loop sleeps.
// Respects prefers-reduced-motion by drawing nothing but short fades.

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
  // letters fly as glyphs, sparks as dots
  glyph?: string
}

interface Ring {
  x: number
  y: number
  r: number
  max: number
  life: number
  color: string
}

interface Beam {
  x1: number
  y1: number
  x2: number
  y2: number
  life: number
  color: string
}

interface Streak {
  x: number
  y: number
  len: number
  speed: number
}

const GRAVITY = 900

export const FX_COLORS = {
  blue: '#0a84ff',
  green: '#34c759',
  orange: '#ff9f0a',
  red: '#ff453a',
  purple: '#bf5af2',
  gold: '#ffcc00',
}

export class Fx {
  private ctx: CanvasRenderingContext2D
  private particles: Particle[] = []
  private rings: Ring[] = []
  private beams: Beam[] = []
  private streaks: Streak[] = []
  private raf = 0
  private last = 0
  private w = 0
  private h = 0
  private rain = 0
  private slow = 1
  private reduced: boolean
  private observer: ResizeObserver

  private canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    this.ctx = canvas.getContext('2d')!
    this.reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(canvas)
    this.resize()
  }

  private resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = this.canvas.clientWidth
    this.h = this.canvas.clientHeight
    this.canvas.width = Math.round(this.w * dpr)
    this.canvas.height = Math.round(this.h * dpr)
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.observer.disconnect()
  }

  // Background rain: 0 is off, 1 is a light drizzle, higher is heavier.
  setRain(intensity: number, slow = 1) {
    this.rain = this.reduced ? 0 : intensity
    this.slow = slow
    const want = Math.round(this.rain * 40)
    while (this.streaks.length < want) this.streaks.push(this.streak(true))
    this.streaks.length = Math.min(this.streaks.length, want)
    this.wake()
  }

  private streak(anywhere: boolean): Streak {
    return {
      x: Math.random() * this.w,
      y: anywhere ? Math.random() * this.h : -20,
      len: 8 + Math.random() * 18,
      speed: 260 + Math.random() * 260,
    }
  }

  // Letters of a cleared word fly apart, with sparks and a ring.
  burst(x: number, y: number, color: string, text = '', strength = 1) {
    if (this.reduced) {
      this.ring(x, y, color, 30)
      return
    }
    for (const [i, ch] of [...text].entries()) {
      const a = -Math.PI / 2 + (i - (text.length - 1) / 2) * 0.35 + (Math.random() - 0.5) * 0.4
      const sp = 220 + Math.random() * 180 * strength
      this.particles.push({
        x: x + (i - text.length / 2) * 10,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        max: 0.9 + Math.random() * 0.3,
        size: 17,
        color,
        glyph: ch,
      })
    }
    const sparks = Math.round(18 * strength)
    for (let i = 0; i < sparks; i++) {
      const a = Math.random() * Math.PI * 2
      const sp = 120 + Math.random() * 320 * strength
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 120,
        life: 0,
        max: 0.4 + Math.random() * 0.5,
        size: 1.5 + Math.random() * 2.5,
        color,
      })
    }
    this.ring(x, y, color, 46 * strength)
    this.wake()
  }

  // Something hit the ground: a low, wide splash.
  splash(x: number, y: number, color: string) {
    if (!this.reduced) {
      for (let i = 0; i < 26; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2
        const sp = 140 + Math.random() * 260
        this.particles.push({
          x,
          y,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          life: 0,
          max: 0.5 + Math.random() * 0.4,
          size: 2 + Math.random() * 3,
          color,
        })
      }
    }
    this.ring(x, y, color, 80)
  }

  ring(x: number, y: number, color: string, max = 50) {
    this.rings.push({ x, y, r: 4, max, life: 0, color })
    this.wake()
  }

  beam(x1: number, y1: number, x2: number, y2: number, color: string) {
    if (this.reduced) return
    this.beams.push({ x1, y1, x2, y2, life: 0, color })
    this.wake()
  }

  private wake() {
    if (this.raf) return
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  private frame = (now: number) => {
    const dt = Math.min(0.05, (now - this.last) / 1000)
    this.last = now
    const c = this.ctx
    c.clearRect(0, 0, this.w, this.h)

    // Rain streaks behind everything, slanted slightly like wind.
    if (this.streaks.length) {
      c.strokeStyle = 'rgba(120, 140, 170, 0.22)'
      c.lineWidth = 1
      c.beginPath()
      for (const s of this.streaks) {
        s.y += s.speed * dt * this.slow * (0.6 + this.rain * 0.4)
        s.x -= s.speed * dt * 0.08 * this.slow
        if (s.y > this.h + 20 || s.x < -20) Object.assign(s, this.streak(false), { x: Math.random() * (this.w + 40) })
        c.moveTo(s.x, s.y)
        c.lineTo(s.x + s.len * 0.08, s.y - s.len)
      }
      c.stroke()
    }

    this.beams = this.beams.filter((b) => (b.life += dt) < 0.16)
    for (const b of this.beams) {
      const t = 1 - b.life / 0.16
      c.strokeStyle = b.color
      c.globalAlpha = t
      c.lineWidth = 4 * t + 1
      c.lineCap = 'round'
      c.shadowColor = b.color
      c.shadowBlur = 12
      c.beginPath()
      c.moveTo(b.x1, b.y1)
      c.lineTo(b.x2, b.y2)
      c.stroke()
    }
    c.shadowBlur = 0

    this.rings = this.rings.filter((r) => (r.life += dt) < 0.45)
    for (const r of this.rings) {
      const t = r.life / 0.45
      // ease-out: fast at first, settling at the edge
      const e = 1 - (1 - t) ** 3
      c.strokeStyle = r.color
      c.globalAlpha = (1 - t) * 0.8
      c.lineWidth = 3 * (1 - t) + 0.5
      c.beginPath()
      c.arc(r.x, r.y, r.r + (r.max - r.r) * e, 0, Math.PI * 2)
      c.stroke()
    }

    this.particles = this.particles.filter((p) => (p.life += dt) < p.max)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const p of this.particles) {
      p.vy += GRAVITY * dt * (p.glyph ? 0.9 : 0.6)
      p.vx *= 0.985
      p.x += p.vx * dt
      p.y += p.vy * dt
      const t = p.life / p.max
      c.globalAlpha = 1 - t * t
      c.fillStyle = p.color
      if (p.glyph) {
        c.save()
        c.translate(p.x, p.y)
        c.rotate(p.vx * 0.002 * p.life * 6)
        c.font = `600 ${p.size}px ui-monospace, "SF Mono", Menlo, monospace`
        c.fillText(p.glyph, 0, 0)
        c.restore()
      } else {
        c.beginPath()
        c.arc(p.x, p.y, p.size * (1 - t * 0.5), 0, Math.PI * 2)
        c.fill()
      }
    }
    c.globalAlpha = 1

    const busy = this.particles.length || this.rings.length || this.beams.length || this.streaks.length
    this.raf = busy ? requestAnimationFrame(this.frame) : 0
  }
}
