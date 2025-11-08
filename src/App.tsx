import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

/**
 * Real-Time Event Gantt — Final Build + Timezone Banner
 * - Fit / + / – zoom (manual mode scrolls horizontally)
 * - Minute ticks every 5 min (labels thin out automatically)
 * - Gray elapsed fill
 * - “Last 5 min” faint band that fades in (plus ⏳ chip)
 * - NOW line with live time badge
 * - Tiny TZ badge next to “Now:”
 */

// ---- Timezone banner (display-only) ----
const TZ = "Asia/Manila";
function tzShortName(tz: string) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: tz, timeZoneName: "short" })
    .formatToParts(new Date());
  return parts.find(p => p.type === "timeZoneName")?.value || tz;
}

type Item = { id: string; title: string; start: string; end: string };

const schedules: Record<"day1" | "day2", Item[]> = {
  day1: [
    { id: "d1_1100_1200", title: "Registration", start: "2025-11-10T11:00:00", end: "2025-11-10T12:00:00" },
    { id: "d1_1200_1210", title: "Introduction of Hosts + Energizer", start: "2025-11-10T12:00:00", end: "2025-11-10T12:10:00" },
    { id: "d1_1210_1215", title: "House Rules & Reminders", start: "2025-11-10T12:10:00", end: "2025-11-10T12:15:00" },
    { id: "d1_1215_1220", title: "Welcome Remarks", start: "2025-11-10T12:15:00", end: "2025-11-10T12:20:00" },
    { id: "d1_1220_1420", title: "Leadership Keynote and Q&A", start: "2025-11-10T12:20:00", end: "2025-11-10T14:20:00" },
    { id: "d1_1420_1450", title: "Snack Time", start: "2025-11-10T14:20:00", end: "2025-11-10T14:50:00" },
    { id: "d1_1450_1510", title: "Post-Workshop Reflections", start: "2025-11-10T14:50:00", end: "2025-11-10T15:10:00" },
    { id: "d1_1510_1640", title: "Business Updates and Q&A", start: "2025-11-10T15:10:00", end: "2025-11-10T16:40:00" },
    { id: "d1_1640_1700", title: "Anchored in Vision: Our C-Suite’s Message to Leaders", start: "2025-11-10T16:40:00", end: "2025-11-10T17:00:00" },
    { id: "d1_1700_1710", title: "Break and Side Chat", start: "2025-11-10T17:00:00", end: "2025-11-10T17:10:00" },
    { id: "d1_1710_1745", title: "Negotiate with the Future in Mind: Lead with Trust, Not Tactics", start: "2025-11-10T17:10:00", end: "2025-11-10T17:45:00" },
    { id: "d1_1745_1835", title: "Beyond Retention: The Art of Negotiating Expansion Through Trust", start: "2025-11-10T17:45:00", end: "2025-11-10T18:35:00" },
    { id: "d1_1835_1935", title: "Dinner", start: "2025-11-10T18:35:00", end: "2025-11-10T19:35:00" },
    { id: "d1_1935_1955", title: "Game / Ice Breaker", start: "2025-11-10T19:35:00", end: "2025-11-10T19:55:00" },
    { id: "d1_1955_2055", title: "Pause. Pivot. Proceed: Emotional Skills for De-escalating Client Tension", start: "2025-11-10T19:55:00", end: "2025-11-10T20:55:00" },
    { id: "d1_2055_2100", title: "Recap", start: "2025-11-10T20:55:00", end: "2025-11-10T21:00:00" },
  ],
  day2: [
    { id: "d2_0900_1000", title: "Registration", start: "2025-11-11T09:00:00", end: "2025-11-11T10:00:00" },
    { id: "d2_1000_1025", title: "Connect & Energize", start: "2025-11-11T10:00:00", end: "2025-11-11T10:25:00" },
    { id: "d2_1025_1215", title: "SOAR Session — DARE: The Trust Rebuild Blueprint", start: "2025-11-11T10:25:00", end: "2025-11-11T12:15:00" },
    { id: "d2_1215_1225", title: "Break and Side Chat", start: "2025-11-11T12:15:00", end: "2025-11-11T12:25:00" },
    { id: "d2_1225_1325", title: "XP Panel", start: "2025-11-11T12:25:00", end: "2025-11-11T13:25:00" },
    { id: "d2_1325_1425", title: "Navigating Delegation Resistance", start: "2025-11-11T13:25:00", end: "2025-11-11T14:25:00" },
    { id: "d2_1425_1455", title: "Snack Time", start: "2025-11-11T14:25:00", end: "2025-11-11T14:55:00" },
    { id: "d2_1455_1530", title: "Cleared to Win: Raising the Bar for Every Rematch", start: "2025-11-11T14:55:00", end: "2025-11-11T15:30:00" },
    { id: "d2_1530_1630", title: "Handle with Care: Legal Negotiations for People-Centric Leaders", start: "2025-11-11T15:30:00", end: "2025-11-11T16:30:00" },
    { id: "d2_1630_1730", title: "Special Activity", start: "2025-11-11T16:30:00", end: "2025-11-11T17:30:00" },
    { id: "d2_1730_1800", title: "Awarding Ceremony", start: "2025-11-11T17:30:00", end: "2025-11-11T18:00:00" },
    { id: "d2_1800_1900", title: "Dinner", start: "2025-11-11T18:00:00", end: "2025-11-11T19:00:00" },
  ],
};

const GRID_STEP_MIN = 5;
const FALLBACK_PX_PER_MIN = 10;

const styles: Record<string, React.CSSProperties> = {
  page: { fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, sans-serif", background: "#f8fafc", minHeight: "100vh", margin: 0 },
  wrap: { maxWidth: 1100, margin: "24px auto", padding: 16 },
  card: { background: "#fff", borderRadius: 16, boxShadow: "0 2px 6px rgba(0,0,0,.06)", border: "1px solid #e2e8f0", padding: 16 },
  header: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginBottom: 8, flexWrap: "wrap" },
  title: { fontSize: 26, fontWeight: 700 },
  badge: { background: "#f1f5f9", padding: "6px 10px", borderRadius: 999, fontSize: 12, color: "#334155", border: "1px solid #e2e8f0" },
  tabs: { display: "flex", gap: 8, marginTop: 6, marginBottom: 8, flexWrap: "wrap" },
  tabBtn: { padding: "8px 14px", borderRadius: 999, fontSize: 13, border: "1px solid #cbd5e1", cursor: "pointer", background: "#fff" },
  tabBtnActive: { background: "#0ea5e9", color: "#fff", borderColor: "#0284c7" },
  zoomBar: { display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" },
  zoomBtn: { padding: "6px 10px", borderRadius: 8, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer" },
  zoomLabel: { fontSize: 12, color: "#475569" },
  timeline: { position: "relative", paddingTop: 48, paddingBottom: 8, width: "100%", background: "#fff", borderRadius: 12 },
  row: { position: "relative", height: 60 },
  bar: { position: "absolute", top: 28, height: 36, borderRadius: 12, overflow: "hidden", border: "1px solid #cbd5e1", background: "#e2e8f0" },
  elapsed: { background: "#cbd5e1", height: "100%" },
  labelWrap: { position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 10px", fontSize: 12 },
  now: { position: "absolute", top: 8, bottom: 8, width: 2, background: "#ef4444" },
  nowLabel: { position: "absolute", top: 0, transform: "translate(-50%, -8px)", fontSize: 10, background: "#fff", padding: "2px 4px", borderRadius: 4, border: "1px solid #e2e8f0", color: "#334155" },
  tick: { position: "absolute", top: 24, bottom: 8, width: 1, background: "#e2e8f0" },
  tickLabel: { position: "absolute", top: 2, fontSize: 10, color: "#64748b", transform: "translateX(-50%)" },
  chip: { position: "absolute", right: 6, top: -18, fontSize: 11, background: "#fff", border: "1px solid #e2e8f0", color: "#334155", padding: "2px 6px", borderRadius: 999, boxShadow: "0 1px 2px rgba(0,0,0,.04)", whiteSpace: "nowrap", pointerEvents: "none", transition: "opacity .3s" },
  legend: { display: "flex", gap: 16, color: "#475569", fontSize: 13, marginTop: 8, flexWrap: "wrap" },
};

function minutesBetween(a: Date, b: Date) {
  return (b.getTime() - a.getTime()) / 60000;
}
function fmtTime(d: Date) {
  // Using viewer’s local timezone for calculations; just formatting display here
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export default function App() {
  const [day, setDay] = useState<"day1" | "day2">("day1");
  const tzShort = useMemo(() => tzShortName(TZ), []);

  const items = useMemo(
    () =>
      (schedules[day] || [])
        .map(b => ({ ...b, startD: new Date(b.start), endD: new Date(b.end) }))
        .sort((a, b) => a.startD.getTime() - b.startD.getTime()),
    [day]
  );

  const start = items[0]?.startD ?? new Date();
  const end = items[items.length - 1]?.endD ?? new Date(start.getTime() + 60 * 60000);
  const totalMin = Math.max(1, minutesBetween(start, end));

  // Live clock
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  // Fit / Manual zoom
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setContainerWidth(containerRef.current?.clientWidth ?? 0);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const [zoomMode, setZoomMode] = useState<"fit" | "manual">("fit");
  const [manualPxPerMin, setManualPxPerMin] = useState(10);

  const pxPerMin = useMemo(() => {
    if (zoomMode === "fit") return containerWidth > 0 ? containerWidth / totalMin : FALLBACK_PX_PER_MIN;
    return manualPxPerMin;
  }, [zoomMode, containerWidth, totalMin, manualPxPerMin]);

  const current = items.find(it => it.startD <= now && now < it.endD) || null;
  const next = items.find(it => it.startD > now) || null;

  return (
    <div style={styles.page}>
      <div style={styles.wrap}>
        <div style={styles.card}>
          <div style={styles.header}>
            <div style={styles.title}>ATHENA ASCEND 4.0 Operations Summit | Nov 10–11, 2025</div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
              <div style={styles.badge}>Now: {fmtTime(now)}</div>
              <div style={styles.badge}>TZ: {tzShort}</div>{/* ← tiny timezone banner */}
            </div>
          </div>

          {/* Day tabs */}
          <div style={styles.tabs}>
            <button style={{ ...styles.tabBtn, ...(day === "day1" ? styles.tabBtnActive : {}) }} onClick={() => setDay("day1")}>Day 1</button>
            <button style={{ ...styles.tabBtn, ...(day === "day2" ? styles.tabBtnActive : {}) }} onClick={() => setDay("day2")}>Day 2</button>
          </div>

          {/* Zoom controls */}
          <div style={styles.zoomBar}>
            <button style={styles.zoomBtn} onClick={() => setZoomMode("fit")}>Fit</button>
            <button
              style={styles.zoomBtn}
              onClick={() => { setZoomMode("manual"); setManualPxPerMin(p => Math.max(2, p * 0.9)); }}
              title="Zoom out"
            >–</button>
            <button
              style={styles.zoomBtn}
              onClick={() => { setZoomMode("manual"); setManualPxPerMin(p => Math.min(300, p * 1.1)); }}
              title="Zoom in"
            >+</button>
            <span style={styles.zoomLabel}>
              {zoomMode === "fit" ? "Zoom: Fit to window" : `Zoom: ${Math.round(manualPxPerMin)} px/min`}
            </span>
          </div>

          {/* Timeline */}
          <div
            ref={containerRef}
            style={{ ...styles.timeline, overflowX: zoomMode === "manual" ? "auto" : "hidden" }}
          >
            <div
              style={{
                position: "relative",
                width: zoomMode === "manual" ? `${totalMin * pxPerMin}px` : "100%"
              }}
            >
              {/* ticks */}
              {(() => {
                const ticks = Array.from({ length: Math.floor(totalMin / GRID_STEP_MIN) + 1 }, (_, i) => i * GRID_STEP_MIN);
                const minLabelSpacingPx = 70;
                const pixelsPerTick = pxPerMin * GRID_STEP_MIN;
                const labelEvery = Math.max(1, Math.ceil(minLabelSpacingPx / pixelsPerTick));
                return ticks.map((m, idx) => {
                  const left = m * pxPerMin;
                  const t = new Date(start.getTime() + m * 60000);
                  const minutes = t.getMinutes();
                  const isHour = minutes === 0;
                  const showLabel = isHour || idx % labelEvery === 0;
                  return (
                    <React.Fragment key={m}>
                      <div style={{ ...styles.tick, left }} />
                      {showLabel && (<div style={{ ...styles.tickLabel, left }}>{fmtTime(t)}</div>)}
                    </React.Fragment>
                  );
                });
              })()}

              {/* bars */}
              {items.map((it) => {
                const left = minutesBetween(start, it.startD) * pxPerMin;
                const durMin = Math.max(0.0001, minutesBetween(it.startD, it.endD));
                const width = durMin * pxPerMin;
                const progress = Math.max(0, Math.min(1, minutesBetween(it.startD, now) / durMin));
                const isCurrent = now >= it.startD && now < it.endD;
                const remainingMin = Math.max(-9999, minutesBetween(now, it.endD));
                const lastWidthPct = (Math.min(5, durMin) / durMin) * 100;
                const baseOpacity = 0.1; // faint guide always visible
                const lastOpacity = remainingMin <= 5
                  ? baseOpacity + Math.max(0, Math.min(1, 1 - remainingMin / 5)) * 0.6
                  : baseOpacity;

                return (
                  <div key={it.id} style={{ ...styles.row }}>
                    <div style={{ ...styles.bar, left, width, background: isCurrent ? "rgba(52,211,153,.25)" : "#e2e8f0" }}>
                      <div style={{ ...styles.elapsed, width: `${progress * 100}%` }} />
                      {/* last 5-min band */}
                      <div
                        style={{
                          position: "absolute",
                          right: 0, top: 0, bottom: 0,
                          width: `${lastWidthPct}%`,
                          background: "rgba(239,68,68,0.25)",
                          opacity: lastOpacity,
                          pointerEvents: "none"
                        }}
                      />
                      {/* labels */}
                      <div style={styles.labelWrap}>
                        <div style={{ fontWeight: 600, paddingRight: 8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</div>
                        <div style={{ color: "#475569" }}>{fmtTime(it.startD)} – {fmtTime(it.endD)}</div>
                      </div>
                      {/* chip */}
                      {durMin >= 5 && (
                        <div style={{ ...styles.chip, opacity: remainingMin <= 5 ? 1 : 0.2 }}>⏳ 5 min left</div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* NOW line */}
              {now >= start && now <= end && (
                <>
                  <div style={{ ...styles.now, left: minutesBetween(start, now) * pxPerMin }} />
                  <div style={{ ...styles.nowLabel, left: minutesBetween(start, now) * pxPerMin }}>{fmtTime(now)}</div>
                </>
              )}
            </div>
          </div>

          {/* status + legend */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            {current ? (
              <span style={styles.badge}>Current: {current.title} · Ends {fmtTime(current.endD)}</span>
            ) : now < start ? (
              <span style={styles.badge}>Starts {fmtTime(start)}</span>
            ) : now > end ? (
              <span style={styles.badge}>Ended {fmtTime(end)}</span>
            ) : next ? (
              <span style={styles.badge}>Next: {next.title} · Starts {fmtTime(next.startD)}</span>
            ) : null}
          </div>

          <div style={styles.legend}>
            <span><Swatch color="#cbd5e1" /> Elapsed</span>
            <span><Swatch color="#e2e8f0" /> Remaining</span>
            <span><Swatch color="rgba(52,211,153,.25)" /> Current block</span>
            <span><Swatch color="rgba(239,68,68,0.25)" /> 5 min remaining</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function Swatch({ color }: { color: string }) {
  return <span style={{ display: "inline-block", width: 12, height: 12, background: color, borderRadius: 3, border: "1px solid #cbd5e1" }} />;
}