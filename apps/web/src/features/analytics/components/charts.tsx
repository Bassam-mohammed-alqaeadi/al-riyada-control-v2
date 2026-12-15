"use client"

// The panel's charts. They are drawn with Recharts inside the panel only, never in the public site, and they follow
// the panel's two themes, its right-to-left layout and its motion rules: time runs from right to left, the value
// axis sits on the right, and nothing animates when less motion was asked for.
import { useId, useSyncExternalStore, type ReactNode } from "react"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { usePanel } from "@/features/panel/panel-provider"
import { usePreferences } from "@/lib/preferences/store"
import { useReducedMotion } from "@/lib/use-reduced-motion"
import type { Point, Total } from "../model"

const LIGHT = { gold: "#ee952b", ink: "#0f1136", ink2: "#3a3f63", ink3: "#6c7291", grid: "rgba(15, 17, 54, .08)", surface: "#ffffff", blue: "#1b66c9", violet: "#7c5cd6", green: "#1c7f54", red: "#c22a2a", amber: "#c98a2b" }
const DARK = { gold: "#f6b453", ink: "#f3f5ff", ink2: "#b9c1e2", ink3: "#808ab5", grid: "rgba(255, 255, 255, .08)", surface: "#101737", blue: "#6db3ff", violet: "#a78bfa", green: "#4ad295", red: "#f07171", amber: "#e0a54a" }

const noopSubscribe = () => () => {}
const useMounted = () => useSyncExternalStore(noopSubscribe, () => true, () => false)

/** The colours of the current theme, for anything that draws with them outside the chart components. */
export function useChartColors() {
  return useChartTheme().colors
}

function useChartTheme() {
  const { dark } = usePanel()
  const preferences = usePreferences()
  const systemReduced = useReducedMotion()
  const mounted = useMounted()
  return { colors: dark ? DARK : LIGHT, animate: mounted && preferences.motion !== "reduced" && !systemReduced }
}

type TipEntry = { dataKey?: string | number; name?: string | number; value?: number | string; color?: string }
type TipProps = { active?: boolean; payload?: readonly TipEntry[]; label?: string | number }

function ChartTip({ active, payload, label, format }: TipProps & { format?: (value: number) => string }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rp-chart-tip" dir="rtl">
      {label !== undefined && <strong>{label}</strong>}
      {payload.map((entry, index) => (
        <div key={String(entry.dataKey ?? index)}>
          <i style={{ background: entry.color }} aria-hidden="true" />
          <span>{entry.name}</span>
          <b className="rp-num">{typeof entry.value === "number" ? (format ? format(entry.value) : entry.value) : entry.value}</b>
        </div>
      ))}
    </div>
  )
}

const tickStyle = (color: string) => ({ fill: color, fontSize: 12, fontFamily: "var(--rp-font)", direction: "ltr" as const, unicodeBidi: "isolate" as const })
const compactNumber = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 })
const truncate = (value: string, max = 22) => value.length <= max ? value : value.slice(0, max - 1).trimEnd() + "…"

/** A titled card around one chart, with a sentence that says what the chart shows for anyone who cannot see it. */
export function ChartCard({ title, hint, summary, children, wide }: { title: string; hint?: string; summary: string; children: ReactNode; wide?: boolean }) {
  return (
    <figure className={"rp-card rp-card-pad rp-chart-card" + (wide ? " rp-chart-card--wide" : "")}>
      <figcaption className="rp-card-head"><div><h2>{title}</h2>{hint && <p>{hint}</p>}</div></figcaption>
      <div className="rp-chart-body" role="img" aria-label={summary}>{children}</div>
    </figure>
  )
}

export function ChartEmpty({ text = "لا توجد بيانات في هذه الفترة." }: { text?: string }) {
  return <p className="rp-chart-empty">{text}</p>
}

/** Requests per day of the period, with the previous period as a dashed line. */
export function TrendChart({ points, compare }: { points: readonly Point[]; compare: boolean }) {
  const { colors, animate } = useChartTheme()
  const gradient = "rp-trend-" + useId().replace(/[^a-zA-Z0-9]/g, "")
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points as Point[]} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <defs>
          <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.gold} stopOpacity={0.32} />
            <stop offset="100%" stopColor={colors.gold} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="label" reversed tickLine={false} axisLine={false} tick={tickStyle(colors.ink3)} minTickGap={26} />
        <YAxis orientation="right" allowDecimals={false} width={30} tickLine={false} axisLine={false} tick={tickStyle(colors.ink3)} />
        <Tooltip content={<ChartTip />} cursor={{ stroke: colors.ink3, strokeOpacity: 0.25 }} />
        {compare && <Area type="monotone" dataKey="previous" name="الفترة السابقة" stroke={colors.ink3} strokeWidth={1.5} strokeDasharray="4 4" fill="none" dot={false} activeDot={{ r: 3 }} isAnimationActive={animate} animationDuration={300} />}
        <Area type="monotone" dataKey="value" name="الطلبات" stroke={colors.gold} strokeWidth={2} fill={`url(#${gradient})`} dot={false} activeDot={{ r: 4 }} isAnimationActive={animate} animationDuration={300} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

/** Vertical bars: one figure per category, such as the value of quotes by status. */
export function ColumnChart({ totals, colorOf, format }: { totals: readonly Total[]; colorOf: (key: string) => string; format?: (value: number) => string }) {
  const { colors, animate } = useChartTheme()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={totals as Total[]} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} vertical={false} />
        <XAxis dataKey="label" reversed tickLine={false} axisLine={false} tick={tickStyle(colors.ink3)} interval={0} />
        <YAxis orientation="right" width={40} allowDecimals={!format} tickLine={false} axisLine={false} tick={tickStyle(colors.ink3)} tickFormatter={value => format ? compactNumber.format(Number(value)) : String(value)} />
        <Tooltip content={<ChartTip format={format} />} cursor={{ fill: colors.grid }} />
        <Bar dataKey="value" name="القيمة" radius={[6, 6, 0, 0]} maxBarSize={56} isAnimationActive={animate} animationDuration={300}>
          {totals.map(total => <Cell key={total.key} fill={colorOf(total.key)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Horizontal bars for ranked lists: the longest bar is the first item, and the names stay readable. */
export function RankChart({ totals, color, colorOf, unit, labelWidth = 160 }: { totals: readonly Total[]; color?: string; colorOf?: (key: string) => string; unit?: string; labelWidth?: number }) {
  const { colors, animate } = useChartTheme()
  // Demo names carry a «(تجريبي)» suffix; it eats label space in the axis, so the axis shows the bare name
  // (the tooltip still carries the full name).
  const shortLabel = (label: string) => label.replace(/ \(تجريبي\)$/, "")
  const longest = totals.reduce((max, total) => Math.max(max, shortLabel(total.label).length), 0)
  const width = Math.min(labelWidth, Math.max(90, longest * 7 + 12))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={totals as Total[]} layout="vertical" margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
        <CartesianGrid stroke={colors.grid} horizontal={false} />
        <XAxis type="number" reversed allowDecimals={false} tickLine={false} axisLine={false} tick={tickStyle(colors.ink3)} />
        <YAxis type="category" dataKey="label" orientation="right" reversed width={width} tickLine={false} axisLine={false} tick={tickStyle(colors.ink2)} tickFormatter={value => truncate(shortLabel(String(value)), Math.floor(width / 7))} />
        <Tooltip content={<ChartTip />} cursor={{ fill: colors.grid }} />
        <Bar dataKey="value" name={unit ?? "العدد"} fill={color ?? colors.gold} radius={[6, 0, 0, 6]} maxBarSize={26} isAnimationActive={animate} animationDuration={300}>
          {colorOf && totals.map(total => <Cell key={total.key} fill={colorOf(total.key)} />)}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** A ring with the total in its middle, and a list beside it that names every slice with its figure and share. */
export function RingChart({ totals, colorOf, center }: { totals: readonly Total[]; colorOf: (key: string) => string; center: string }) {
  const { animate } = useChartTheme()
  const total = totals.reduce((sum, entry) => sum + entry.value, 0)
  return (
    <div className="rp-ring">
      <div className="rp-ring-chart">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={totals as Total[]} dataKey="value" nameKey="label" cx="50%" cy="50%" innerRadius="62%" outerRadius="90%" paddingAngle={2} stroke="none" isAnimationActive={animate} animationDuration={300}>
              {totals.map(entry => <Cell key={entry.key} fill={colorOf(entry.key)} />)}
            </Pie>
            <Tooltip content={<ChartTip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="rp-ring-center" aria-hidden="true"><strong className="rp-num">{total}</strong><small>{center}</small></div>
      </div>
      <ul className="rp-chart-legend">
        {totals.map(entry => (
          <li key={entry.key}>
            <i style={{ background: colorOf(entry.key) }} aria-hidden="true" />
            <span>{entry.label}</span>
            <b className="rp-num">{entry.value}</b>
            <small className="rp-num">{total > 0 ? Math.round((entry.value / total) * 100) : 0}%</small>
          </li>
        ))}
      </ul>
    </div>
  )
}
