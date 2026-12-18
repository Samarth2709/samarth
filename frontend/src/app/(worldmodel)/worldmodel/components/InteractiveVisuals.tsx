"use client";

import { useMemo, useState } from "react";
import {
  MATCHED_DEC16_BY_SCENE,
  PROFILE_SNAPSHOTS,
  REJECTED_IDEAS,
  ROOFLINE_ROWS,
  STARTUP_PLANNERS,
  STRICT_FP32_LADDER,
  TREE_DEPTHS,
  type RejectCategory,
} from "../data";

export function KernelProfileInspector() {
  const [selectedId, setSelectedId] = useState<"baseline" | "tree" | "final">(
    "baseline"
  );
  const [showRoofline, setShowRoofline] = useState(false);

  const snapshot =
    PROFILE_SNAPSHOTS.find((s) => s.id === selectedId) ?? PROFILE_SNAPSHOTS[0];

  return (
    <div className="wm-widget">
      <div className="wm-widget-head">
        <div>
          <p className="wm-widget-title">Where the GPU time went (Nsight traces)</p>
          <p className="wm-widget-sub">
            Switch versions to see how the bottleneck shifted from one attention kernel to thousands of small GEMMs.
          </p>
        </div>
        <div className="wm-tabs" role="tablist" aria-label="Profiler snapshot">
          {PROFILE_SNAPSHOTS.map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={selectedId === item.id}
              className={`wm-tab ${selectedId === item.id ? "active" : ""}`}
              onClick={() => setSelectedId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="wm-metric-strip">
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">GPU time / call</div>
          <div className="wm-mini-stat-val">{snapshot.gpuMs.toFixed(1)} ms</div>
        </div>
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">Kernels / call</div>
          <div className="wm-mini-stat-val">
            {snapshot.kernels.toLocaleString()}
          </div>
        </div>
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">Average kernel</div>
          <div className="wm-mini-stat-val">{snapshot.avgUs.toFixed(1)} us</div>
        </div>
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">GPU idle</div>
          <div className="wm-mini-stat-val">{snapshot.idlePct.toFixed(1)}%</div>
        </div>
      </div>

      <p style={{ fontSize: "14px", marginBottom: "14px" }}>{snapshot.summary}</p>

      <div className="wm-bars">
        {snapshot.topKernels.map((kernel) => (
          <div key={kernel.name} className="wm-bar-row">
            <div className="wm-bar-meta">
              <span className="wm-bar-name">
                <code>{kernel.name}</code>
                <span className="wm-bar-note">
                  {kernel.runs.toLocaleString()} runs, {kernel.avgUs.toFixed(1)} us avg
                </span>
              </span>
              <span className="wm-bar-num">
                {kernel.totalMs.toFixed(1)} ms ({kernel.sharePct}%)
              </span>
            </div>
            <div className="wm-bar-track">
              <div
                className={`wm-bar-fill ${
                  kernel.custom
                    ? "teal"
                    : selectedId === "baseline"
                    ? "slate"
                    : "blue"
                }`}
                style={{ width: `${Math.max(4, kernel.sharePct)}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "16px" }}>
        <button
          type="button"
          className="wm-tab active"
          style={{ border: "1px solid var(--wm-border-strong)" }}
          onClick={() => setShowRoofline((v) => !v)}
        >
          {showRoofline
            ? "Hide Nsight Compute roofline counters"
            : "Inspect Nsight Compute roofline counters (1 tree round)"}
        </button>
      </div>

      {showRoofline && (
        <div className="wm-table-wrap" style={{ marginTop: "12px", marginBottom: 0 }}>
          <table className="wm-table">
            <thead>
              <tr>
                <th>Kernel group</th>
                <th className="num">Kernels</th>
                <th className="num">TFLOP/s</th>
                <th className="num">DRAM GB/s</th>
                <th className="num">FLOP/byte</th>
                <th className="num">SM busy</th>
                <th className="num">Occupancy</th>
              </tr>
            </thead>
            <tbody>
              {ROOFLINE_ROWS.map((row) => (
                <tr key={row.kind}>
                  <td>{row.kind}</td>
                  <td className="num">{row.kernels}</td>
                  <td className="num">{row.tflops.toFixed(2)}</td>
                  <td className="num">{row.dramGbs}</td>
                  <td className="num">{row.ai.toFixed(1)}</td>
                  <td className="num">{row.smBusy}%</td>
                  <td className="num">{row.occupancy}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="wm-note" style={{ padding: "0 12px 12px", margin: 0 }}>
            L4 ceilings: 30.3 TFLOP/s FP32 and 300 GB/s DRAM bandwidth. Across 60 search rounds sampled every 10 us, median DRAM throughput was 46.1 GB/s (15.4% of peak).
          </p>
        </div>
      )}
    </div>
  );
}

export function SearchTreeVisualizer() {
  const [mode, setMode] = useState<"tree" | "flat">("tree");
  const [selectedDepth, setSelectedDepth] = useState<number>(4);

  const depthInfo = TREE_DEPTHS[selectedDepth];
  const totalPerRound = mode === "tree" ? 480 : 1500;
  const totalPerCall = totalPerRound * 30;

  return (
    <div className="wm-widget">
      <div className="wm-widget-head">
        <div>
          <p className="wm-widget-title">Flat CEM vs. TreeCEM rollout geometry</p>
          <p className="wm-widget-sub">
            Click any depth (0 to 4) to inspect node counts, context slots, and the kernel changes that target it.
          </p>
        </div>
        <div className="wm-tabs" role="tablist" aria-label="Rollout structure">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "tree"}
            className={`wm-tab ${mode === "tree" ? "active" : ""}`}
            onClick={() => setMode("tree")}
          >
            TreeCEM (480 / round)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "flat"}
            className={`wm-tab ${mode === "flat" ? "active" : ""}`}
            onClick={() => setMode("flat")}
          >
            Flat CEM (1,500 / round)
          </button>
        </div>
      </div>

      <div className="wm-metric-strip">
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">Nodes per round</div>
          <div className="wm-mini-stat-val">{totalPerRound.toLocaleString()}</div>
        </div>
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">Nodes per 30-round call</div>
          <div className="wm-mini-stat-val">{totalPerCall.toLocaleString()}</div>
        </div>
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">Scored leaves / round</div>
          <div className="wm-mini-stat-val">300</div>
        </div>
        <div className="wm-mini-stat">
          <div className="wm-mini-stat-label">Work vs. flat</div>
          <div className="wm-mini-stat-val">
            {mode === "tree" ? "-68.0%" : "Baseline"}
          </div>
        </div>
      </div>

      <div className="wm-depth-grid">
        {TREE_DEPTHS.map((d) => {
          const count = mode === "tree" ? d.treeNodes : d.flatNodes;
          const fillPct = Math.round((count / 300) * 100);
          return (
            <button
              key={d.depth}
              type="button"
              className={`wm-depth-btn ${
                selectedDepth === d.depth ? "active" : ""
              }`}
              onClick={() => setSelectedDepth(d.depth)}
            >
              <div className="wm-depth-label">Depth {d.depth}</div>
              <div className="wm-depth-count">{count}</div>
              <div
                className="wm-bar-track"
                style={{ height: "6px", marginTop: "6px" }}
              >
                <div
                  className={`wm-bar-fill ${mode === "tree" ? "blue" : "slate"}`}
                  style={{ width: `${fillPct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="wm-depth-detail">
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "8px 14px",
            marginBottom: "8px",
            alignItems: "center",
          }}
        >
          <span className="wm-badge blue">Depth {depthInfo.depth}</span>
          <span style={{ fontFamily: "var(--wm-font-mono)", fontSize: "12.5px" }}>
            {mode === "tree"
              ? `${depthInfo.treeNodes} unique nodes (${Math.round(
                  (1 - depthInfo.treeNodes / depthInfo.flatNodes) * 100
                )}% fewer than flat)`
              : `${depthInfo.flatNodes} independent rows`}
          </span>
          <span style={{ fontSize: "12.5px", color: "var(--wm-muted)" }}>
            Context: {depthInfo.contextLen}
          </span>
        </div>
        <p style={{ margin: "0 0 8px", fontSize: "14px" }}>
          {depthInfo.windowNote}
        </p>
        <p style={{ margin: 0, fontSize: "13.5px", color: "var(--wm-ink)" }}>
          <strong>Targeted optimization:</strong> {depthInfo.keyOpt}
        </p>
      </div>
    </div>
  );
}

export function BenchmarkExplorer() {
  const [view, setView] = useState<"fp32" | "matched" | "batch">("fp32");
  const [scene, setScene] = useState<"12" | "6" | "20">("12");

  const matchedRows = MATCHED_DEC16_BY_SCENE[scene];

  return (
    <div className="wm-widget">
      <div className="wm-widget-head">
        <div>
          <p className="wm-widget-title">NVIDIA L4 benchmark explorer</p>
          <p className="wm-widget-sub">
            Each view keeps its own measured baseline denominator separate so portable and kernel-tuned runs are never mixed.
          </p>
        </div>
        <div className="wm-tabs" role="tablist" aria-label="Benchmark view">
          <button
            type="button"
            role="tab"
            aria-selected={view === "fp32"}
            className={`wm-tab ${view === "fp32" ? "active" : ""}`}
            onClick={() => setView("fp32")}
          >
            Strict FP32 ladder (93 ms)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "matched"}
            className={`wm-tab ${view === "matched" ? "active" : ""}`}
            onClick={() => setView("matched")}
          >
            Matched Dec 16 (56 ms BF16)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={view === "batch"}
            className={`wm-tab ${view === "batch" ? "active" : ""}`}
            onClick={() => setView("batch")}
          >
            Batch of 8 serving
          </button>
        </div>
      </div>

      {view === "fp32" && (
        <>
          <div className="wm-bars">
            {STRICT_FP32_LADDER.map((row) => {
              const pct = Math.max(3, (row.ms / 901.1) * 100);
              return (
                <div key={row.label} className="wm-bar-row">
                  <div className="wm-bar-meta">
                    <span className="wm-bar-name">
                      {row.label}
                      <span className="wm-bar-note">{row.note}</span>
                    </span>
                    <span className="wm-bar-num">
                      {row.ms.toFixed(1)} ms ({row.speedupVsBaseline.toFixed(2)}x)
                    </span>
                  </div>
                  <div className="wm-bar-track">
                    <div
                      className={`wm-bar-fill ${row.tone}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="wm-note">
            Top three and final rows come from the December 11 independent L4 run (scenes 12 and 20 pooled, 20 pairs). The four middle ablation rows come from the cumulative 24-request ablation on scenes 6 and 20 starting from a 153.2 ms tree reference.
          </p>
        </>
      )}

      {view === "matched" && (
        <>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "10px",
              marginBottom: "14px",
            }}
          >
            <span style={{ fontSize: "13.5px", color: "var(--wm-muted)" }}>
              Single process, 30 shuffled sets per scene on one L4 (portable root planner, no custom L4 kernels).
            </span>
            <div className="wm-tabs" role="tablist" aria-label="Scene">
              {(["12", "6", "20"] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={scene === s}
                  className={`wm-tab ${scene === s ? "active" : ""}`}
                  onClick={() => setScene(s)}
                >
                  Scene {s}
                </button>
              ))}
            </div>
          </div>

          <div className="wm-bars">
            {matchedRows.map((row) => {
              const maxMs = matchedRows[0].medianMs;
              const pct = Math.max(3, (row.medianMs / maxMs) * 100);
              return (
                <div
                  key={`${row.planner}-${row.precision}`}
                  className="wm-bar-row"
                >
                  <div className="wm-bar-meta">
                    <span className="wm-bar-name">
                      {row.planner} ({row.precision})
                      <span className="wm-bar-note">
                        p95 {row.p95Ms.toFixed(1)} ms, {row.successes}/288 PushT
                      </span>
                    </span>
                    <span className="wm-bar-num">
                      {row.medianMs.toFixed(2)} ms ({row.vsCompiled.toFixed(2)}x)
                    </span>
                  </div>
                  <div className="wm-bar-track">
                    <div
                      className={`wm-bar-fill ${row.tone}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <p className="wm-note">
            Speedups compare against compiled FP32 in the same process. On scene 12, BF16 replay reaches 15.58x over compiled FP32 (95% CI: 15.30x to 15.73x) and 2.66x over the public tree.
          </p>
        </>
      )}

      {view === "batch" && (
        <>
          <div className="wm-metric-strip">
            <div className="wm-mini-stat">
              <div className="wm-mini-stat-label">Throughput (batch 8)</div>
              <div className="wm-mini-stat-val">13.55 calls/s</div>
            </div>
            <div className="wm-mini-stat">
              <div className="wm-mini-stat-label">Speedup vs. compiled</div>
              <div className="wm-mini-stat-val">12.13x</div>
            </div>
            <div className="wm-mini-stat">
              <div className="wm-mini-stat-label">Board power (mean)</div>
              <div className="wm-mini-stat-val">70 W vs. 71 W</div>
            </div>
            <div className="wm-mini-stat">
              <div className="wm-mini-stat-label">Energy per plan</div>
              <div className="wm-mini-stat-val">62.9 J to 5.2 J</div>
            </div>
          </div>

          <div className="wm-table-wrap" style={{ margin: "12px 0 0" }}>
            <table className="wm-table">
              <thead>
                <tr>
                  <th>Metric (Batch of 8, FP32, L4)</th>
                  <th className="num">Compiled baseline</th>
                  <th className="num">TreeCEM T29</th>
                  <th className="num">Change</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Batch wall time (scene 12, L4 B)</td>
                  <td className="num">7,166.2 ms</td>
                  <td className="num">590.6 ms</td>
                  <td className="num">12.13x faster</td>
                </tr>
                <tr>
                  <td>Confirmation run (scene 12, L4 C)</td>
                  <td className="num">7,288.4 ms</td>
                  <td className="num">610.0 ms</td>
                  <td className="num">11.95x faster</td>
                </tr>
                <tr>
                  <td>Sustained throughput (L4 B)</td>
                  <td className="num">1.11 calls/s</td>
                  <td className="num">13.60 calls/s</td>
                  <td className="num">12.2x higher</td>
                </tr>
                <tr>
                  <td>Mean GPU utilization</td>
                  <td className="num">96%</td>
                  <td className="num">99%</td>
                  <td className="num">+3 pp</td>
                </tr>
                <tr>
                  <td>Peak allocated GPU memory</td>
                  <td className="num">531 MiB</td>
                  <td className="num">505 MiB</td>
                  <td className="num">-26 MiB</td>
                </tr>
                <tr>
                  <td>Energy per planning call</td>
                  <td className="num">62.9 J</td>
                  <td className="num">5.2 J</td>
                  <td className="num">12.1x less</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="wm-note">
            A batch of 8 serves 8 independent robot requests (separate images, seeds, and CEM distributions). Single-request latency for one caller is the batch latency (590.6 ms), not batch latency divided by 8.
          </p>
        </>
      )}
    </div>
  );
}

export function StartupBreakEvenCalculator() {
  const [calls, setCalls] = useState<number>(1000);
  const [warmCache, setWarmCache] = useState<boolean>(false);

  const rows = useMemo(() => {
    return STARTUP_PLANNERS.map((p) => {
      const startup =
        warmCache && p.warmCacheFirstCallS !== null
          ? p.warmCacheFirstCallS
          : p.coldFirstCallS;
      const warmTotalS = (Math.max(0, calls - 1) * p.warmMs) / 1000;
      const totalS = startup + warmTotalS;
      return {
        ...p,
        startup,
        totalS,
        usedColdFallback: warmCache && p.warmCacheFirstCallS === null,
      };
    });
  }, [calls, warmCache]);

  const maxTotal = Math.max(...rows.map((r) => r.totalS), 1);
  const fastest = rows.reduce((best, cur) =>
    cur.totalS < best.totalS ? cur : best
  );

  return (
    <div className="wm-widget">
      <div className="wm-widget-head">
        <div>
          <p className="wm-widget-title">
            Warm-up break-even calculator (scene 12 timings)
          </p>
          <p className="wm-widget-sub">
            Slide session length to see when lower per-call latency pays back compilation and CUDA Graph capture.
          </p>
        </div>
        <div className="wm-tabs" role="tablist" aria-label="Cache mode">
          <button
            type="button"
            role="tab"
            aria-selected={!warmCache}
            className={`wm-tab ${!warmCache ? "active" : ""}`}
            onClick={() => setWarmCache(false)}
          >
            Cold container
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={warmCache}
            className={`wm-tab ${warmCache ? "active" : ""}`}
            onClick={() => setWarmCache(true)}
          >
            Warm cache (FP32)
          </button>
        </div>
      </div>

      <div className="wm-slider-row">
        <label htmlFor="wm-calls-slider" style={{ fontSize: "14px", fontWeight: 500 }}>
          Planning calls in session:{" "}
          <span style={{ fontFamily: "var(--wm-font-mono)", color: "var(--wm-blue)" }}>
            {calls.toLocaleString()}
          </span>
        </label>
        <span className="wm-badge pass">
          Fastest total: {fastest.label} ({fastest.totalS.toFixed(1)} s)
        </span>
      </div>

      <input
        id="wm-calls-slider"
        type="range"
        min={1}
        max={3000}
        step={10}
        value={calls}
        onChange={(e) => setCalls(Number(e.target.value))}
        className="wm-slider"
      />

      <div className="wm-bars" style={{ marginTop: "16px" }}>
        {rows.map((r) => {
          const pct = Math.max(2, (r.totalS / maxTotal) * 100);
          return (
            <div key={r.id} className="wm-bar-row">
              <div className="wm-bar-meta">
                <span className="wm-bar-name">
                  {r.label}
                  <span className="wm-bar-note">
                    {r.startup.toFixed(1)} s first call + {r.warmMs.toFixed(1)} ms warm
                    {r.usedColdFallback ? " (cold cache timing)" : ""}
                  </span>
                </span>
                <span className="wm-bar-num">{r.totalS.toFixed(1)} s</span>
              </div>
              <div className="wm-bar-track">
                <div
                  className={`wm-bar-fill ${r.tone}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="wm-note">
        From a cold container, BF16 replay beats the public FP32 tree after about 830 calls (77.3 s extra setup / 93.35 ms saved per call). FP32 replay beats the public tree after about 2,050 calls.
      </p>
    </div>
  );
}

export function RejectedIdeasLog() {
  const [filter, setFilter] = useState<RejectCategory>("all");

  const items =
    filter === "all"
      ? REJECTED_IDEAS
      : REJECTED_IDEAS.filter((item) => item.category === filter);

  return (
    <div className="wm-widget">
      <div className="wm-widget-head">
        <div>
          <p className="wm-widget-title">What did not survive testing</p>
          <p className="wm-widget-sub">
            Selected dead ends and rejected speedups from our 91 recorded experiments (I01-I60 and T01-T31).
          </p>
        </div>
        <div className="wm-tabs" role="tablist" aria-label="Failure category">
          {(
            [
              ["all", "All"],
              ["quality", "Quality gate"],
              ["slower", "Slower"],
              ["hardware", "L2 / power"],
              ["numerical", "Drift / noise"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={filter === key}
              className={`wm-tab ${filter === key ? "active" : ""}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="wm-log-list">
        {items.map((item) => (
          <div key={item.id} className="wm-log-card">
            <div className="wm-log-top">
              <span className="wm-log-id">{item.id}</span>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <span
                  style={{
                    fontFamily: "var(--wm-font-mono)",
                    fontSize: "12px",
                    color: "var(--wm-muted)",
                  }}
                >
                  {item.measured}
                </span>
                <span
                  className={`wm-badge ${
                    item.category === "quality"
                      ? "fail"
                      : item.category === "hardware"
                      ? "amber"
                      : "slate"
                  }`}
                >
                  {item.categoryLabel}
                </span>
              </div>
            </div>
            <p className="wm-log-title">{item.title}</p>
            <p className="wm-log-body">{item.whyFailed}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
