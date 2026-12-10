'use client'

import { useEffect, useRef } from 'react'
import type { SeasonalIntensity } from '@/src/config/seasonal'

interface SnowCanvasProps {
  intensity?: SeasonalIntensity
}

interface Flake {
  x: number
  y: number
  layer: 0 | 1 | 2 // 0: far, 1: mid, 2: near
  radius: number
  speedY: number
  driftAmp: number
  driftFreq: number
  driftPhase: number
  opacity: number
  rotation: number
  rotationSpeed: number
  isCrystal: boolean
}

const INTENSITY_MULTIPLIER: Record<SeasonalIntensity, number> = {
  low: 0.55,
  medium: 1,
  high: 1.55,
}

/** Pre-renders a soft radial-gradient snowflake sprite onto an offscreen canvas. */
function createSoftFlakeSprite(size: number, blurFactor: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const half = size / 2
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half)
  const coreStop = Math.max(0.05, 0.35 - blurFactor * 0.2)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)')
  grad.addColorStop(coreStop, 'rgba(255, 252, 245, 0.85)')
  grad.addColorStop(0.72, 'rgba(242, 238, 229, 0.28)')
  grad.addColorStop(1, 'rgba(242, 238, 229, 0)')

  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  return canvas
}

/** Pre-renders a delicate 6-pointed crystalline snowflake sprite. */
function createCrystalFlakeSprite(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas

  const half = size / 2
  const arm = half * 0.82

  ctx.translate(half, half)
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.92)'
  ctx.lineCap = 'round'
  ctx.lineWidth = Math.max(1, size * 0.055)

  for (let i = 0; i < 6; i++) {
    ctx.save()
    ctx.rotate((Math.PI / 3) * i)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.lineTo(0, -arm)
    // Small side branches
    ctx.moveTo(0, -arm * 0.52)
    ctx.lineTo(-arm * 0.22, -arm * 0.72)
    ctx.moveTo(0, -arm * 0.52)
    ctx.lineTo(arm * 0.22, -arm * 0.72)
    ctx.stroke()
    ctx.restore()
  }

  return canvas
}

function computeTargetCount(
  width: number,
  height: number,
  intensity: SeasonalIntensity
): number {
  const area = width * height
  // Baseline ~55 flakes at 1440x900 (1,296,000 px²)
  const areaScaled = Math.round((area / 23500) * INTENSITY_MULTIPLIER[intensity])
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4
  const hardwareFactor = cores <= 2 ? 0.55 : cores <= 4 ? 0.78 : 1
  const count = Math.round(areaScaled * hardwareFactor)
  return Math.max(18, Math.min(130, count))
}

function createFlake(width: number, height: number, randomY: boolean): Flake {
  const roll = Math.random()
  const layer: 0 | 1 | 2 = roll < 0.48 ? 0 : roll < 0.84 ? 1 : 2

  const radiusByLayer = [
    1.5 + Math.random() * 1.2, // far
    2.6 + Math.random() * 1.6, // mid
    4.2 + Math.random() * 2.4, // near
  ]
  const speedByLayer = [
    18 + Math.random() * 14, // far
    32 + Math.random() * 20, // mid
    50 + Math.random() * 26, // near
  ]
  const opacityByLayer = [
    0.26 + Math.random() * 0.2, // far
    0.45 + Math.random() * 0.24, // mid
    0.66 + Math.random() * 0.24, // near
  ]

  const isCrystal = layer > 0 && Math.random() < (layer === 2 ? 0.26 : 0.12)

  return {
    x: Math.random() * width,
    y: randomY ? Math.random() * height : -12 - Math.random() * 24,
    layer,
    radius: radiusByLayer[layer],
    speedY: speedByLayer[layer],
    driftAmp: 10 + layer * 8 + Math.random() * 10,
    driftFreq: 0.45 + Math.random() * 0.55,
    driftPhase: Math.random() * Math.PI * 2,
    opacity: opacityByLayer[layer],
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * (isCrystal ? 0.65 : 0.25),
    isCrystal,
  }
}

export default function SnowCanvas({ intensity = 'medium' }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d', { alpha: true })
    if (!ctx) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const finePointerQuery = window.matchMedia('(pointer: fine)')

    let width = window.innerWidth
    let height = window.innerHeight
    let dpr = Math.min(window.devicePixelRatio || 1, 2)

    // Pre-rendered sprites for fast blitting
    const softFarSprite = createSoftFlakeSprite(24, 0.9)
    const softMidSprite = createSoftFlakeSprite(32, 0.45)
    const softNearSprite = createSoftFlakeSprite(40, 0.15)
    const crystalSprite = createCrystalFlakeSprite(40)
    const softSprites = [softFarSprite, softMidSprite, softNearSprite]

    let flakes: Flake[] = []
    let activeCount = computeTargetCount(width, height, intensity)
    let degraded = false

    const resizeCanvas = () => {
      width = window.innerWidth
      height = window.innerHeight
      dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      const target = computeTargetCount(width, height, intensity)
      activeCount = degraded ? Math.max(14, Math.floor(target * 0.6)) : target
      if (flakes.length < activeCount) {
        while (flakes.length < activeCount) {
          flakes.push(createFlake(width, height, true))
        }
      } else if (flakes.length > activeCount) {
        flakes.length = activeCount
      }
    }

    resizeCanvas()

    const drawFlake = (flake: Flake) => {
      const sprite = flake.isCrystal ? crystalSprite : softSprites[flake.layer]
      const drawSize = flake.radius * (flake.isCrystal ? 3.2 : 2.6)
      ctx.save()
      ctx.globalAlpha = flake.opacity
      ctx.translate(flake.x, flake.y)
      if (flake.isCrystal) {
        ctx.rotate(flake.rotation)
      }
      ctx.drawImage(sprite, -drawSize / 2, -drawSize / 2, drawSize, drawSize)
      ctx.restore()
    }

    const renderStaticOverlay = () => {
      ctx.clearRect(0, 0, width, height)
      const staticCount = Math.min(28, activeCount)
      for (let i = 0; i < staticCount; i++) {
        drawFlake(flakes[i])
      }
    }

    // Respect prefers-reduced-motion: render a subtle static snow overlay with zero animation loop
    if (motionQuery.matches) {
      renderStaticOverlay()
      const handleMotionChange = () => {
        if (motionQuery.matches) renderStaticOverlay()
      }
      motionQuery.addEventListener('change', handleMotionChange)
      return () => {
        motionQuery.removeEventListener('change', handleMotionChange)
      }
    }

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0
    let isTabVisible = document.visibilityState === 'visible'
    let isInViewport = true
    let pointerWindTarget = 0
    let pointerWindCurrent = 0
    let lastPointerX: number | null = null

    // FPS monitor for auto-degrade below ~45 FPS
    let frameCount = 0
    let fpsAccum = 0

    const tick = (now: number) => {
      if (!isTabVisible || !isInViewport) {
        rafId = 0
        return
      }

      const rawDt = (now - lastTime) / 1000
      lastTime = now
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05)
      elapsed += dt

      // Auto-degrade check over ~1.5s windows
      if (!degraded) {
        frameCount += 1
        fpsAccum += rawDt
        if (fpsAccum >= 1.5) {
          const avgFps = frameCount / fpsAccum
          if (avgFps < 45 && activeCount > 20) {
            degraded = true
            activeCount = Math.max(16, Math.floor(activeCount * 0.6))
            flakes.length = activeCount
          }
          frameCount = 0
          fpsAccum = 0
        }
      }

      // Gentle global wind + decaying pointer influence
      const globalWind = Math.sin(elapsed * 0.18) * 14 + Math.cos(elapsed * 0.07) * 8
      pointerWindCurrent += (pointerWindTarget - pointerWindCurrent) * Math.min(1, dt * 4)
      pointerWindTarget *= Math.pow(0.25, dt)

      ctx.clearRect(0, 0, width, height)

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]
        const layerWindScale = f.layer === 0 ? 0.55 : f.layer === 1 ? 0.85 : 1.15
        const sineDrift = Math.sin(elapsed * f.driftFreq + f.driftPhase) * f.driftAmp

        f.y += f.speedY * dt
        f.x += (globalWind * layerWindScale + pointerWindCurrent * layerWindScale + sineDrift) * dt
        f.rotation += f.rotationSpeed * dt

        if (f.y > height + 16) {
          f.y = -12
          f.x = Math.random() * width
        }
        if (f.x > width + 20) {
          f.x = -16
        } else if (f.x < -20) {
          f.x = width + 16
        }

        drawFlake(f)
      }

      rafId = window.requestAnimationFrame(tick)
    }

    const startLoop = () => {
      if (rafId === 0 && isTabVisible && isInViewport) {
        lastTime = performance.now()
        rafId = window.requestAnimationFrame(tick)
      }
    }

    const stopLoop = () => {
      if (rafId !== 0) {
        window.cancelAnimationFrame(rafId)
        rafId = 0
      }
    }

    const handleVisibility = () => {
      isTabVisible = document.visibilityState === 'visible'
      if (isTabVisible) {
        startLoop()
      } else {
        stopLoop()
      }
    }

    let resizeTimer: ReturnType<typeof setTimeout> | null = null
    const handleResize = () => {
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        resizeCanvas()
      }, 150)
    }

    const handlePointerMove = (e: PointerEvent) => {
      if (!finePointerQuery.matches) return
      if (lastPointerX !== null) {
        const dx = e.clientX - lastPointerX
        pointerWindTarget = Math.max(-45, Math.min(45, dx * 1.4))
      }
      lastPointerX = e.clientX
    }

    const observer = new IntersectionObserver(
      (entries) => {
        isInViewport = entries[0]?.isIntersecting ?? true
        if (isInViewport) {
          startLoop()
        } else {
          stopLoop()
        }
      },
      { threshold: 0 }
    )
    observer.observe(canvas)

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('resize', handleResize, { passive: true })
    window.addEventListener('pointermove', handlePointerMove, { passive: true })

    startLoop()

    return () => {
      stopLoop()
      if (resizeTimer) clearTimeout(resizeTimer)
      observer.disconnect()
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('resize', handleResize)
      window.removeEventListener('pointermove', handlePointerMove)
    }
  }, [intensity])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-40 h-full w-full"
    />
  )
}
