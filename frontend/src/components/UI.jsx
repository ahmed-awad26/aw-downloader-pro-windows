import { motion } from 'framer-motion'
import clsx from 'clsx'

// ── Card ─────────────────────────────────────────────────────
export function Card({ children, className, glow, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={clsx('card', glow && 'card--glow', className)}
      style={{
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--r)',
        overflow: 'hidden',
        backdropFilter: 'blur(12px)',
        boxShadow: glow ? 'var(--glow-blue)' : '0 4px 24px rgba(0,0,0,.4)',
        ...props.style,
      }}
      {...props}
    >
      {children}
    </motion.div>
  )
}

export function CardHeader({ children, action, style }) {
  return (
    <div style={{
      padding: '12px 16px',
      borderBottom: '1px solid var(--border)',
      display: 'flex', alignItems: 'center', gap: 10,
      ...style,
    }}>
      {children}
      {action && <div style={{ marginLeft: 'auto' }}>{action}</div>}
    </div>
  )
}

export function CardTitle({ children, icon }) {
  return (
    <span style={{
      fontSize: '.65rem', fontWeight: 800, color: 'var(--text3)',
      textTransform: 'uppercase', letterSpacing: '.1em',
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      {icon && <span>{icon}</span>}
      {children}
    </span>
  )
}

export function CardBody({ children, style }) {
  return <div style={{ padding: '14px 16px', ...style }}>{children}</div>
}

// ── Button ───────────────────────────────────────────────────
const BTN_VARIANTS = {
  primary: {
    background: 'var(--accent)',
    color: '#fff',
    '--hover-bg': 'var(--accent2)',
  },
  secondary: {
    background: 'var(--surface2)',
    color: 'var(--text)',
    border: '1px solid var(--border2)',
  },
  danger: {
    background: 'rgba(239,68,68,.15)',
    color: 'var(--red)',
    border: '1px solid rgba(239,68,68,.25)',
  },
  success: {
    background: 'rgba(16,185,129,.15)',
    color: 'var(--green)',
    border: '1px solid rgba(16,185,129,.25)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--text2)',
    border: '1px solid var(--border)',
  },
  purple: {
    background: 'rgba(139,92,246,.2)',
    color: 'var(--purple2)',
    border: '1px solid rgba(139,92,246,.3)',
  },
}

const BTN_SIZES = {
  xs: { padding: '3px 9px', fontSize: '.7rem', borderRadius: '5px' },
  sm: { padding: '6px 12px', fontSize: '.78rem' },
  md: { padding: '9px 18px', fontSize: '.875rem' },
  lg: { padding: '12px 24px', fontSize: '1rem' },
}

export function Button({
  children, variant = 'secondary', size = 'md',
  block, loading, icon, onClick, disabled, style, type = 'button',
}) {
  return (
    <motion.button
      type={type}
      whileHover={{ opacity: disabled ? 1 : .88, y: -1 }}
      whileTap={{ scale: disabled ? 1 : .97 }}
      disabled={disabled || loading}
      onClick={onClick}
      style={{
        ...BTN_VARIANTS[variant],
        ...BTN_SIZES[size],
        borderRadius: 'var(--r-sm)',
        fontWeight: 600,
        fontFamily: 'var(--sans)',
        cursor: disabled ? 'not-allowed' : 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        width: block ? '100%' : undefined,
        opacity: disabled ? .5 : 1,
        transition: 'background .15s, box-shadow .15s',
        whiteSpace: 'nowrap',
        ...style,
      }}
    >
      {loading ? <span className="anim-spin" style={{ display: 'inline-block' }}>⟳</span>
                : icon && <span style={{ fontSize: '.95em' }}>{icon}</span>}
      {children}
    </motion.button>
  )
}

// ── Badge / Pill ─────────────────────────────────────────────
const BADGE_COLORS = {
  blue:    ['rgba(59,130,246,.15)',   'var(--accent)',   'rgba(59,130,246,.3)'],
  purple:  ['rgba(139,92,246,.15)',   'var(--purple2)',  'rgba(139,92,246,.3)'],
  cyan:    ['rgba(6,182,212,.15)',    'var(--cyan2)',    'rgba(6,182,212,.3)'],
  green:   ['rgba(16,185,129,.15)',   'var(--green2)',   'rgba(16,185,129,.3)'],
  red:     ['rgba(239,68,68,.15)',    'var(--red2)',     'rgba(239,68,68,.3)'],
  yellow:  ['rgba(245,158,11,.15)',   'var(--yellow2)',  'rgba(245,158,11,.3)'],
  pink:    ['rgba(236,72,153,.15)',   'var(--pink)',     'rgba(236,72,153,.3)'],
  gray:    ['var(--surface3)',        'var(--text3)',    'var(--border)'],
}

export function Badge({ children, color = 'blue', pulse }) {
  const [bg, text, border] = BADGE_COLORS[color] || BADGE_COLORS.gray
  return (
    <span style={{
      background: bg, color: text, border: `1px solid ${border}`,
      padding: '2px 9px', borderRadius: 20,
      fontSize: '.65rem', fontWeight: 800,
      letterSpacing: '.05em', textTransform: 'uppercase',
      display: 'inline-flex', alignItems: 'center', gap: 4,
      animation: pulse ? 'pulse-glow 2s ease-in-out infinite' : undefined,
    }}>
      {children}
    </span>
  )
}

// ── Toggle Switch ────────────────────────────────────────────
export function Toggle({ checked, onChange, label, description }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 0', borderBottom: '1px solid var(--border)',
    }}>
      <div style={{ flex: 1, paddingRight: 16 }}>
        {label && <div style={{ fontSize: '.82rem', fontWeight: 600, color: 'var(--text)' }}>{label}</div>}
        {description && <div style={{ fontSize: '.72rem', color: 'var(--text3)', marginTop: 2 }}>{description}</div>}
      </div>
      <label style={{ position: 'relative', display: 'inline-block', width: 40, height: 22, flexShrink: 0, cursor: 'pointer' }}>
        <input
          type="checkbox"
          checked={checked}
          onChange={e => onChange(e.target.checked)}
          style={{ opacity: 0, width: 0, height: 0 }}
        />
        <span style={{
          position: 'absolute', inset: 0,
          background: checked ? 'rgba(59,130,246,.3)' : 'var(--border2)',
          border: checked ? '1px solid var(--accent)' : '1px solid var(--border2)',
          borderRadius: 22,
          transition: '.2s',
        }}>
          <span style={{
            position: 'absolute',
            height: 16, width: 16,
            left: checked ? 21 : 3, bottom: 2,
            background: checked ? 'var(--accent)' : 'var(--text3)',
            borderRadius: '50%',
            transition: '.2s',
            boxShadow: checked ? '0 0 6px var(--accent)' : 'none',
          }} />
        </span>
      </label>
    </div>
  )
}

// ── Progress Bar ─────────────────────────────────────────────
export function ProgressBar({ value = 0, color = 'blue', height = 4 }) {
  const gradients = {
    blue:   'linear-gradient(90deg, var(--accent), var(--accent2))',
    green:  'linear-gradient(90deg, var(--green), var(--green2))',
    purple: 'linear-gradient(90deg, var(--purple), var(--purple2))',
    red:    'linear-gradient(90deg, var(--red), var(--red2))',
    cyan:   'linear-gradient(90deg, var(--cyan), var(--cyan2))',
  }
  return (
    <div style={{
      height, background: 'var(--border)', borderRadius: height,
      overflow: 'hidden', width: '100%',
    }}>
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, value)}%` }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{
          height: '100%',
          background: gradients[color] || gradients.blue,
          borderRadius: height,
        }}
      />
    </div>
  )
}

// ── Field ────────────────────────────────────────────────────
export function Field({ label, hint, children, style }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, ...style }}>
      {label && (
        <label style={{
          fontSize: '.65rem', fontWeight: 800, color: 'var(--text3)',
          textTransform: 'uppercase', letterSpacing: '.08em',
        }}>{label}</label>
      )}
      {children}
      {hint && <span style={{ fontSize: '.68rem', color: 'var(--text3)', lineHeight: 1.4 }}>{hint}</span>}
    </div>
  )
}

// ── Section Title ────────────────────────────────────────────
export function SectionTitle({ children }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      fontSize: '.62rem', fontWeight: 800, color: 'var(--text3)',
      textTransform: 'uppercase', letterSpacing: '.12em',
      paddingBottom: 8, marginBottom: 2,
    }}>
      {children}
      <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
    </div>
  )
}

// ── Empty State ───────────────────────────────────────────────
export function Empty({ icon = '📭', title, subtitle }) {
  return (
    <div style={{
      padding: '48px 24px', textAlign: 'center',
      display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
    }}>
      <div style={{ fontSize: '2.5rem', opacity: .35 }}>{icon}</div>
      {title && <div style={{ fontSize: '.9rem', fontWeight: 600, color: 'var(--text2)' }}>{title}</div>}
      {subtitle && <div style={{ fontSize: '.78rem', color: 'var(--text3)' }}>{subtitle}</div>}
    </div>
  )
}

// ── Spinner ───────────────────────────────────────────────────
export function Spinner({ size = 18, color = 'var(--accent)' }) {
  return (
    <span style={{
      display: 'inline-block', width: size, height: size,
      border: `2px solid ${color}40`,
      borderTop: `2px solid ${color}`,
      borderRadius: '50%',
      animation: 'spin 0.7s linear infinite',
    }} />
  )
}

// ── Log Box ───────────────────────────────────────────────────
export function LogBox({ lines = [] }) {
  const ref = import('react').then(r => r.useRef(null))
  return (
    <div style={{
      background: 'var(--bg2)', border: '1px solid var(--border)',
      borderRadius: 'var(--r-sm)', padding: 10,
      fontFamily: 'var(--mono)', fontSize: '.68rem',
      maxHeight: 180, overflowY: 'auto',
      lineHeight: 1.55, color: 'var(--text3)',
    }}>
      {lines.length === 0
        ? <span style={{ color: 'var(--text3)', opacity: .5 }}>(no output yet)</span>
        : lines.map((l, i) => (
          <div key={i} style={{
            color: /^ERROR/i.test(l) ? 'var(--red2)'
                 : /✔|Done|100%/i.test(l) ? 'var(--green2)'
                 : /^\[download\]/.test(l) ? 'var(--accent3)'
                 : 'var(--text3)',
          }}>{l}</div>
        ))
      }
    </div>
  )
}

// ── Notification Toast ────────────────────────────────────────
const NOTIF_STYLES = {
  success: { border: 'var(--green)',  icon: '✓' },
  error:   { border: 'var(--red)',    icon: '✗' },
  info:    { border: 'var(--accent)', icon: 'ℹ' },
  warning: { border: 'var(--yellow)', icon: '⚠' },
}

export function NotificationToast({ notifications }) {
  return (
    <div style={{
      position: 'fixed', bottom: 20, right: 16, zIndex: 9999,
      display: 'flex', flexDirection: 'column', gap: 8, maxWidth: 320,
    }}>
      {notifications.map(n => {
        const s = NOTIF_STYLES[n.type] || NOTIF_STYLES.info
        return (
          <motion.div
            key={n.id}
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 40 }}
            style={{
              background: 'var(--surface)',
              border: `1px solid ${s.border}44`,
              borderRadius: 'var(--r)',
              padding: '10px 14px',
              display: 'flex', alignItems: 'flex-start', gap: 10,
              boxShadow: '0 8px 32px rgba(0,0,0,.6)',
              backdropFilter: 'blur(12px)',
            }}
          >
            <span style={{ color: s.border, fontSize: '1rem', flexShrink: 0 }}>{s.icon}</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '.82rem', color: 'var(--text)' }}>{n.title}</div>
              {n.message && <div style={{ fontSize: '.75rem', color: 'var(--text3)', marginTop: 2 }}>{n.message}</div>}
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}
