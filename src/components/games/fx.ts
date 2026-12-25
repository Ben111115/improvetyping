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

type Point = { x: number; y: number }

// A homing shot: leaves the barrel with a little sideways kick, then steers
// into its target, so fast typing reads as a volley of curved tracers.
interface Bolt {
  x: number
  y: number
  vx: number
  vy: number
  aim: () => Point | null
  last: Point
  trail: Point[]
  life: number
  color: string
  ghost?: string
  onHit?: (at: Point) => void
}

const BOLT_SPEED = 2400
const TRAIL = 6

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
  private bolts: Bolt[] = []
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

  // Fire from (x, y) at a moving target. ghost keeps drawing a word at the
  // target until impact, for a word already gone from the DOM.
  shoot(
    x: number,
    y: number,
    aim: () => Point | null,
    color: string,
    opts: { ghost?: string; onHit?: (at: Point) => void } = {},
  ) {
    const first = aim()
    if (!first) return
    if (this.reduced) {
      opts.onHit?.(first)
      return
    }
    const a = Math.atan2(first.y - y, first.x - x) + (Math.random() - 0.5) * 0.9
    this.bolts.push({
      x,
      y,
      vx: Math.cos(a) * BOLT_SPEED * 0.7,
      vy: Math.sin(a) * BOLT_SPEED * 0.7,
      aim,
      last: first,
      trail: [],
      life: 0,
      color,
      ...opts,
    })
    // Muzzle flash: a tight ring and a few sparks along the barrel.
    this.ring(x, y, color, 14)
    const dir = Math.atan2(first.y - y, first.x - x)
    for (let i = 0; i < 5; i++) {
      const s = dir + (Math.random() - 0.5) * 0.8
      const sp = 200 + Math.random() * 200
      this.particles.push({
        x,
        y,
        vx: Math.cos(s) * sp,
        vy: Math.sin(s) * sp,
        life: 0,
        max: 0.18,
        size: 1.6,
        color: '#fff',
      })
    }
    this.wake()
  }

  private impact(b: Bolt) {
    for (let i = 0; i < 7; i++) {
      const a = Math.atan2(b.vy, b.vx) + Math.PI + (Math.random() - 0.5) * 2
      const sp = 120 + Math.random() * 220
      this.particles.push({
        x: b.x,
        y: b.y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0,
        max: 0.25 + Math.random() * 0.2,
        size: 1.5 + Math.random() * 1.5,
        color: b.color,
      })
    }
    this.ring(b.x, b.y, b.color, 18)
    b.onHit?.({ x: b.x, y: b.y })
  }

  private drawBolts(dt: number) {
    const c = this.ctx
    const hit: Bolt[] = []
    this.bolts = this.bolts.filter((b) => {
      b.life += dt
      b.last = b.aim() ?? b.last
      const dx = b.last.x - b.x
      const dy = b.last.y - b.y
      const dist = Math.hypot(dx, dy)
      if (dist < BOLT_SPEED * dt + 8 || b.life > 0.5) {
        b.x = b.last.x
        b.y = b.last.y
        hit.push(b)
        return false
      }
      // Steer toward the target; the turn rate grows so no shot can orbit.
      const k = Math.min(1, dt * (14 + b.life * 60))
      b.vx += ((dx / dist) * BOLT_SPEED - b.vx) * k
      b.vy += ((dy / dist) * BOLT_SPEED - b.vy) * k
      b.trail.push({ x: b.x, y: b.y })
      if (b.trail.length > TRAIL) b.trail.shift()
      b.x += b.vx * dt
      b.y += b.vy * dt
      return true
    })
    for (const b of hit) this.impact(b)

    c.save()
    c.globalCompositeOperation = 'lighter'
    c.lineCap = 'round'
    for (const b of this.bolts) {
      if (b.ghost) {
        c.globalAlpha = 0.9
        c.fillStyle = b.color
        c.font = '600 17px ui-monospace, "SF Mono", Menlo, monospace'
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.fillText(b.ghost, b.last.x, b.last.y)
      }
      // Tapered comet tail: older segments thinner and fainter.
      const pts = [...b.trail, { x: b.x, y: b.y }]
      c.shadowColor = b.color
      c.shadowBlur = 14
      for (let i = 1; i < pts.length; i++) {
        const t = i / (pts.length - 1)
        c.globalAlpha = t * 0.9
        c.strokeStyle = b.color
        c.lineWidth = 1 + t * 5
        c.beginPath()
        c.moveTo(pts[i - 1].x, pts[i - 1].y)
        c.lineTo(pts[i].x, pts[i].y)
        c.stroke()
      }
      // Hot white core at the head.
      c.globalAlpha = 1
      c.fillStyle = '#fff'
      c.beginPath()
      c.arc(b.x, b.y, 3.2, 0, Math.PI * 2)
      c.fill()
    }
    c.restore()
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

    this.drawBolts(dt)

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

    const busy = this.particles.length || this.rings.length || this.bolts.length || this.streaks.length
    this.raf = busy ? requestAnimationFrame(this.frame) : 0
  }
}
