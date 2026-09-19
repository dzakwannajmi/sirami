"use client"

// Adapted from reactbits.dev's ProfileCard (3D tilt profile card), per
// CLAUDE.md 3.1's component reference for the Team page. The original
// uses a colorful purple/blue holographic shine and glow by default;
// per CLAUDE.md's rule that reactbits effects get toned down to
// black/white/gray since theme.css has no accent color, every color in
// ProfileCard.css was desaturated to grayscale and the default
// gradient/glow props below were changed from blue to white. No new
// color outside theme.css was introduced.
import * as React from "react"

import "./ProfileCard.css"

const DEFAULT_INNER_GRADIENT =
  "linear-gradient(145deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.02) 100%)"
const DEFAULT_BEHIND_GLOW_COLOR = "rgba(255, 255, 255, 0.5)"

const ANIMATION_CONFIG = {
  INITIAL_DURATION: 1200,
  INITIAL_X_OFFSET: 70,
  INITIAL_Y_OFFSET: 60,
  DEVICE_BETA_OFFSET: 20,
  ENTER_TRANSITION_MS: 180,
} as const

function clamp(value: number, min = 0, max = 100) {
  return Math.min(Math.max(value, min), max)
}

function round(value: number, precision = 3) {
  return parseFloat(value.toFixed(precision))
}

function adjust(value: number, fromMin: number, fromMax: number, toMin: number, toMax: number) {
  return round(toMin + ((toMax - toMin) * (value - fromMin)) / (fromMax - fromMin))
}

interface TiltEngine {
  setImmediate(x: number, y: number): void
  setTarget(x: number, y: number): void
  toCenter(): void
  beginInitial(durationMs: number): void
  getCurrent(): { x: number; y: number; tx: number; ty: number }
  cancel(): void
}

export interface ProfileCardProps {
  avatarUrl?: string
  iconUrl?: string
  grainUrl?: string
  innerGradient?: string
  behindGlowEnabled?: boolean
  behindGlowColor?: string
  behindGlowSize?: string
  className?: string
  enableTilt?: boolean
  enableMobileTilt?: boolean
  mobileTiltSensitivity?: number
  miniAvatarUrl?: string
  name: string
  title?: string
  handle?: string
  status?: string
  contactText?: string
  showUserInfo?: boolean
  onContactClick?: () => void
}

function ProfileCardComponent({
  avatarUrl,
  iconUrl,
  grainUrl,
  innerGradient,
  behindGlowEnabled = true,
  behindGlowColor,
  behindGlowSize,
  className = "",
  enableTilt = true,
  enableMobileTilt = false,
  mobileTiltSensitivity = 5,
  miniAvatarUrl,
  name,
  title = "",
  handle,
  status,
  contactText = "Contact",
  showUserInfo = false,
  onContactClick,
}: ProfileCardProps) {
  const wrapRef = React.useRef<HTMLDivElement>(null)
  const shellRef = React.useRef<HTMLDivElement>(null)

  const enterTimerRef = React.useRef<number | null>(null)
  const leaveRafRef = React.useRef<number | null>(null)

  const tiltEngine = React.useMemo<TiltEngine | null>(() => {
    if (!enableTilt) return null

    let rafId: number | null = null
    let running = false
    let lastTs = 0

    let currentX = 0
    let currentY = 0
    let targetX = 0
    let targetY = 0

    const DEFAULT_TAU = 0.14
    const INITIAL_TAU = 0.6
    let initialUntil = 0

    const setVarsFromXY = (x: number, y: number) => {
      const shell = shellRef.current
      const wrap = wrapRef.current
      if (!shell || !wrap) return

      const width = shell.clientWidth || 1
      const height = shell.clientHeight || 1

      const percentX = clamp((100 / width) * x)
      const percentY = clamp((100 / height) * y)

      const centerX = percentX - 50
      const centerY = percentY - 50

      const properties: Record<string, string> = {
        "--pointer-x": `${percentX}%`,
        "--pointer-y": `${percentY}%`,
        "--background-x": `${adjust(percentX, 0, 100, 35, 65)}%`,
        "--background-y": `${adjust(percentY, 0, 100, 35, 65)}%`,
        "--pointer-from-center": `${clamp(Math.hypot(percentY - 50, percentX - 50) / 50, 0, 1)}`,
        "--pointer-from-top": `${percentY / 100}`,
        "--pointer-from-left": `${percentX / 100}`,
        "--rotate-x": `${round(-(centerX / 5))}deg`,
        "--rotate-y": `${round(centerY / 4)}deg`,
      }

      for (const [key, value] of Object.entries(properties)) {
        wrap.style.setProperty(key, value)
      }
    }

    const step = (ts: number) => {
      if (!running) return
      if (lastTs === 0) lastTs = ts
      const dt = (ts - lastTs) / 1000
      lastTs = ts

      const tau = ts < initialUntil ? INITIAL_TAU : DEFAULT_TAU
      const k = 1 - Math.exp(-dt / tau)

      currentX += (targetX - currentX) * k
      currentY += (targetY - currentY) * k

      setVarsFromXY(currentX, currentY)

      const stillFar = Math.abs(targetX - currentX) > 0.05 || Math.abs(targetY - currentY) > 0.05

      if (stillFar || document.hasFocus()) {
        rafId = requestAnimationFrame(step)
      } else {
        running = false
        lastTs = 0
        if (rafId) {
          cancelAnimationFrame(rafId)
          rafId = null
        }
      }
    }

    const start = () => {
      if (running) return
      running = true
      lastTs = 0
      rafId = requestAnimationFrame(step)
    }

    const engine: TiltEngine = {
      setImmediate(x, y) {
        currentX = x
        currentY = y
        setVarsFromXY(currentX, currentY)
      },
      setTarget(x, y) {
        targetX = x
        targetY = y
        start()
      },
      toCenter() {
        const shell = shellRef.current
        if (!shell) return
        engine.setTarget(shell.clientWidth / 2, shell.clientHeight / 2)
      },
      beginInitial(durationMs) {
        initialUntil = performance.now() + durationMs
        start()
      },
      getCurrent() {
        return { x: currentX, y: currentY, tx: targetX, ty: targetY }
      },
      cancel() {
        if (rafId) cancelAnimationFrame(rafId)
        rafId = null
        running = false
        lastTs = 0
      },
    }

    return engine
  }, [enableTilt])

  const getOffsets = (evt: { clientX: number; clientY: number }, el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    return { x: evt.clientX - rect.left, y: evt.clientY - rect.top }
  }

  const handlePointerMove = React.useCallback(
    (event: PointerEvent) => {
      const shell = shellRef.current
      if (!shell || !tiltEngine) return
      const { x, y } = getOffsets(event, shell)
      tiltEngine.setTarget(x, y)
    },
    [tiltEngine]
  )

  const handlePointerEnter = React.useCallback(
    (event: PointerEvent) => {
      const shell = shellRef.current
      if (!shell || !tiltEngine) return

      shell.classList.add("active")
      shell.classList.add("entering")
      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current)
      enterTimerRef.current = window.setTimeout(() => {
        shell.classList.remove("entering")
      }, ANIMATION_CONFIG.ENTER_TRANSITION_MS)

      const { x, y } = getOffsets(event, shell)
      tiltEngine.setTarget(x, y)
    },
    [tiltEngine]
  )

  const handlePointerLeave = React.useCallback(() => {
    const shell = shellRef.current
    if (!shell || !tiltEngine) return

    tiltEngine.toCenter()

    const checkSettle = () => {
      const { x, y, tx, ty } = tiltEngine.getCurrent()
      const settled = Math.hypot(tx - x, ty - y) < 0.6
      if (settled) {
        shell.classList.remove("active")
        leaveRafRef.current = null
      } else {
        leaveRafRef.current = requestAnimationFrame(checkSettle)
      }
    }
    if (leaveRafRef.current) cancelAnimationFrame(leaveRafRef.current)
    leaveRafRef.current = requestAnimationFrame(checkSettle)
  }, [tiltEngine])

  const handleDeviceOrientation = React.useCallback(
    (event: DeviceOrientationEvent) => {
      const shell = shellRef.current
      if (!shell || !tiltEngine) return

      const { beta, gamma } = event
      if (beta == null || gamma == null) return

      const centerX = shell.clientWidth / 2
      const centerY = shell.clientHeight / 2
      const x = clamp(centerX + gamma * mobileTiltSensitivity, 0, shell.clientWidth)
      const y = clamp(
        centerY + (beta - ANIMATION_CONFIG.DEVICE_BETA_OFFSET) * mobileTiltSensitivity,
        0,
        shell.clientHeight
      )

      tiltEngine.setTarget(x, y)
    },
    [tiltEngine, mobileTiltSensitivity]
  )

  React.useEffect(() => {
    if (!enableTilt || !tiltEngine) return

    const shell = shellRef.current
    if (!shell) return

    shell.addEventListener("pointerenter", handlePointerEnter)
    shell.addEventListener("pointermove", handlePointerMove)
    shell.addEventListener("pointerleave", handlePointerLeave)

    const handleClick = () => {
      if (!enableMobileTilt || location.protocol !== "https:") return
      const anyMotion = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<"granted" | "denied">
      }
      if (anyMotion && typeof anyMotion.requestPermission === "function") {
        anyMotion
          .requestPermission()
          .then((state) => {
            if (state === "granted") {
              window.addEventListener("deviceorientation", handleDeviceOrientation)
            }
          })
          .catch(console.error)
      } else {
        window.addEventListener("deviceorientation", handleDeviceOrientation)
      }
    }
    shell.addEventListener("click", handleClick)

    const initialX = (shell.clientWidth || 0) - ANIMATION_CONFIG.INITIAL_X_OFFSET
    const initialY = ANIMATION_CONFIG.INITIAL_Y_OFFSET
    tiltEngine.setImmediate(initialX, initialY)
    tiltEngine.toCenter()
    tiltEngine.beginInitial(ANIMATION_CONFIG.INITIAL_DURATION)

    return () => {
      shell.removeEventListener("pointerenter", handlePointerEnter)
      shell.removeEventListener("pointermove", handlePointerMove)
      shell.removeEventListener("pointerleave", handlePointerLeave)
      shell.removeEventListener("click", handleClick)
      window.removeEventListener("deviceorientation", handleDeviceOrientation)
      if (enterTimerRef.current) window.clearTimeout(enterTimerRef.current)
      if (leaveRafRef.current) cancelAnimationFrame(leaveRafRef.current)
      tiltEngine.cancel()
      shell.classList.remove("entering")
    }
  }, [
    enableTilt,
    enableMobileTilt,
    tiltEngine,
    handlePointerMove,
    handlePointerEnter,
    handlePointerLeave,
    handleDeviceOrientation,
  ])

  const cardStyle = React.useMemo(
    () =>
      ({
        "--icon": iconUrl ? `url(${iconUrl})` : "none",
        "--grain": grainUrl ? `url(${grainUrl})` : "none",
        "--inner-gradient": innerGradient ?? DEFAULT_INNER_GRADIENT,
        "--behind-glow-color": behindGlowColor ?? DEFAULT_BEHIND_GLOW_COLOR,
        "--behind-glow-size": behindGlowSize ?? "50%",
      }) as React.CSSProperties,
    [iconUrl, grainUrl, innerGradient, behindGlowColor, behindGlowSize]
  )

  const handleContactClick = React.useCallback(() => {
    onContactClick?.()
  }, [onContactClick])

  return (
    <div ref={wrapRef} className={`pc-card-wrapper ${className}`.trim()} style={cardStyle}>
      {behindGlowEnabled && <div className="pc-behind" />}
      <div ref={shellRef} className="pc-card-shell">
        <section className="pc-card">
          <div className="pc-inside">
            <div className="pc-shine" />
            <div className="pc-glare" />
            <div className="pc-content pc-avatar-content">
              {avatarUrl && (
                <img
                  className="avatar"
                  src={avatarUrl}
                  alt={`${name || "User"} avatar`}
                  loading="lazy"
                  onError={(e) => {
                    e.currentTarget.style.display = "none"
                  }}
                />
              )}
              {showUserInfo && (
                <div className="pc-user-info">
                  <div className="pc-user-details">
                    <div className="pc-mini-avatar">
                      <img
                        src={miniAvatarUrl || avatarUrl}
                        alt={`${name || "User"} mini avatar`}
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.style.opacity = "0.5"
                          if (avatarUrl) e.currentTarget.src = avatarUrl
                        }}
                      />
                    </div>
                    <div className="pc-user-text">
                      {handle && <div className="pc-handle">@{handle}</div>}
                      {status && <div className="pc-status">{status}</div>}
                    </div>
                  </div>
                  <button
                    className="pc-contact-btn"
                    onClick={handleContactClick}
                    style={{ pointerEvents: "auto" }}
                    type="button"
                    aria-label={`Contact ${name || "user"}`}
                  >
                    {contactText}
                  </button>
                </div>
              )}
            </div>
            <div className="pc-content">
              <div className="pc-details">
                <h3>{name}</h3>
                {title && <p>{title}</p>}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export const ProfileCard = React.memo(ProfileCardComponent)
