"use client";

import { useEffect, useState } from "react";

export function ReadingProgressBar() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(1, Math.max(0, scrollTop / docHeight)));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update, { passive: true });
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="wm-progress-track" aria-hidden="true">
      <div
        className="wm-progress-fill"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}

export function WorldModelLoopDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 210"
          role="img"
          aria-label="LeWorldModel planning loop: camera images go into the encoder, then CEM runs 30 rounds of 300 five-step rollouts through the 6-layer predictor"
        >
          <defs>
            <marker
              id="arr-dark"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#4a4a4a" />
            </marker>
            <marker
              id="arr-blue"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1a66cc" />
            </marker>
          </defs>

          {/* Left: Images */}
          <rect
            x="16"
            y="48"
            width="124"
            height="72"
            rx="6"
            fill="#fafafa"
            stroke="#d9d9d9"
          />
          <text
            x="78"
            y="76"
            textAnchor="middle"
            fontFamily="var(--font-wm-sans)"
            fontSize="12.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Camera + Goal
          </text>
          <text
            x="78"
            y="95"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#6b6b6b"
          >
            2 x 224 x 224 RGB
          </text>

          {/* Arrow to Encoder */}
          <line
            x1="140"
            y1="84"
            x2="178"
            y2="84"
            stroke="#4a4a4a"
            strokeWidth="1.5"
            markerEnd="url(#arr-dark)"
          />

          {/* Encoder */}
          <rect
            x="184"
            y="48"
            width="124"
            height="72"
            rx="6"
            fill="#fafafa"
            stroke="#d9d9d9"
          />
          <text
            x="246"
            y="75"
            textAnchor="middle"
            fontFamily="var(--font-wm-sans)"
            fontSize="12.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            ViT Encoder
          </text>
          <text
            x="246"
            y="93"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#6b6b6b"
          >
            192-d latent z
          </text>
          <text
            x="246"
            y="109"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10"
            fill="#0f766e"
          >
            1.6% of call time
          </text>

          {/* Arrow to Search box */}
          <line
            x1="308"
            y1="84"
            x2="346"
            y2="84"
            stroke="#1a66cc"
            strokeWidth="1.5"
            markerEnd="url(#arr-blue)"
          />

          {/* Dashed CEM Search container */}
          <rect
            x="352"
            y="18"
            width="412"
            height="174"
            rx="8"
            fill="#fbfdff"
            stroke="#c9dcf7"
            strokeDasharray="5 4"
          />
          <text
            x="368"
            y="38"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fontWeight="600"
            fill="#1a66cc"
          >
            CEM SEARCH LOOP · 30 ROUNDS (98.3% OF CALL TIME)
          </text>

          {/* Predictor */}
          <rect
            x="370"
            y="54"
            width="166"
            height="68"
            rx="6"
            fill="#ffffff"
            stroke="#1a66cc"
            strokeWidth="1.4"
          />
          <text
            x="453"
            y="78"
            textAnchor="middle"
            fontFamily="var(--font-wm-sans)"
            fontSize="12.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            6-Layer Predictor
          </text>
          <text
            x="453"
            y="96"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#4a4a4a"
          >
            300 plans x 5 steps
          </text>
          <text
            x="453"
            y="112"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10"
            fill="#6b6b6b"
          >
            3-frame context window
          </text>

          {/* Arrow Predictor -> Score */}
          <line
            x1="536"
            y1="88"
            x2="584"
            y2="88"
            stroke="#1a66cc"
            strokeWidth="1.6"
            className="wm-anim-flow"
            markerEnd="url(#arr-blue)"
          />

          {/* Score + Elites */}
          <rect
            x="590"
            y="54"
            width="156"
            height="68"
            rx="6"
            fill="#ffffff"
            stroke="#d9d9d9"
          />
          <text
            x="668"
            y="78"
            textAnchor="middle"
            fontFamily="var(--font-wm-sans)"
            fontSize="12.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Score &amp; Refit
          </text>
          <text
            x="668"
            y="96"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#4a4a4a"
          >
            L2(z_final, z_goal)
          </text>
          <text
            x="668"
            y="112"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10"
            fill="#6b6b6b"
          >
            keep top 30 elites
          </text>

          {/* Animated feedback loop arrow */}
          <path
            d="M 668 122 L 668 164 L 453 164 L 453 128"
            fill="none"
            stroke="#1a66cc"
            strokeWidth="1.6"
            className="wm-anim-flow"
            markerEnd="url(#arr-blue)"
          />
          <text
            x="560"
            y="156"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#1a66cc"
          >
            resample 300 new plans (x30 rounds)
          </text>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        One LeWorldModel planning call encodes two camera frames once, then loops through the 6-layer predictor 30 times. Almost the entire 901 ms budget sits inside the dashed box.
      </figcaption>
    </figure>
  );
}

export function AttentionTileDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 245"
          role="img"
          aria-label="Comparison of a 64 by 64 CUTLASS attention block versus our 3 by 3 short attention input"
        >
          {/* Left panel: 64x64 wasted tile */}
          <text
            x="24"
            y="26"
            fontFamily="var(--font-wm-sans)"
            fontSize="13.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Baseline: PyTorch library kernel
          </text>
          <text
            x="24"
            y="44"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#d95b26"
          >
            64 x 64 tile · 0.55 ms x 924 launches = 507.6 ms
          </text>

          {/* 64x64 grid representation (8x8 subdivisions) */}
          <g transform="translate(24, 58)">
            <rect
              x="0"
              y="0"
              width="160"
              height="160"
              rx="4"
              fill="#fafafa"
              stroke="#d9d9d9"
            />
            {[20, 40, 60, 80, 100, 120, 140].map((v) => (
              <g key={v}>
                <line x1={v} y1="0" x2={v} y2="160" stroke="#efefef" strokeWidth="1" />
                <line x1="0" y1={v} x2="160" y2={v} stroke="#efefef" strokeWidth="1" />
              </g>
            ))}
            {/* Actual 3x3 work in top-left corner */}
            <rect
              x="2"
              y="2"
              width="14"
              height="14"
              rx="2"
              fill="#d95b26"
              className="wm-anim-tile"
            />
            <text
              x="80"
              y="88"
              textAnchor="middle"
              fontFamily="var(--font-wm-sans)"
              fontSize="12"
              fill="#888888"
            >
              99.8% padded zeros
            </text>
            <text
              x="80"
              y="105"
              textAnchor="middle"
              fontFamily="var(--font-wm-mono)"
              fontSize="10.5"
              fill="#999999"
            >
              (4,096 slots for 9 entries)
            </text>
            {/* Callout pointer to the 3x3 corner */}
            <path
              d="M 19 9 L 52 24"
              stroke="#d95b26"
              strokeWidth="1.2"
              fill="none"
            />
            <text
              x="56"
              y="28"
              fontFamily="var(--font-wm-mono)"
              fontSize="10.5"
              fontWeight="600"
              fill="#d95b26"
            >
              actual 3x3 input
            </text>
          </g>

          {/* Center divider arrow */}
          <g transform="translate(360, 128)">
            <line
              x1="0"
              y1="0"
              x2="48"
              y2="0"
              stroke="#1f1f1f"
              strokeWidth="1.5"
              className="wm-anim-flow-slow"
            />
            <path d="M 45 -5 L 54 0 L 45 5 z" fill="#1f1f1f" />
            <text
              x="26"
              y="-10"
              textAnchor="middle"
              fontFamily="var(--font-wm-mono)"
              fontSize="10.5"
              fill="#4a4a4a"
            >
              direct math
            </text>
          </g>

          {/* Right panel: Direct 1..3 token attention */}
          <text
            x="442"
            y="26"
            fontFamily="var(--font-wm-sans)"
            fontSize="13.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Our fix: Direct short attention
          </text>
          <text
            x="442"
            y="44"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#0f766e"
          >
            1 to 3 keys · identical math · ~3 ms total
          </text>

          <g transform="translate(442, 66)">
            {[
              { label: "Token 1", x: 0, cls: "wm-anim-pulse" },
              { label: "Token 2", x: 96, cls: "wm-anim-pulse-d1" },
              { label: "Token 3 (new)", x: 192, cls: "wm-anim-pulse-d2" },
            ].map((tok) => (
              <g key={tok.label} transform={`translate(${tok.x}, 0)`}>
                <rect
                  x="0"
                  y="0"
                  width="86"
                  height="36"
                  rx="5"
                  fill="#edfaf7"
                  stroke="#0f766e"
                  strokeWidth="1.2"
                  className={tok.cls}
                />
                <text
                  x="43"
                  y="22"
                  textAnchor="middle"
                  fontFamily="var(--font-wm-mono)"
                  fontSize="10.5"
                  fill="#0f766e"
                >
                  {tok.label}
                </text>
              </g>
            ))}

            {/* Converging lines to dot-product + softmax */}
            <path
              d="M 43 36 L 139 66 M 139 36 L 139 66 M 235 36 L 139 66"
              stroke="#0f766e"
              strokeWidth="1.3"
              className="wm-anim-flow"
              fill="none"
            />

            <rect
              x="36"
              y="68"
              width="206"
              height="36"
              rx="5"
              fill="#ffffff"
              stroke="#1f1f1f"
            />
            <text
              x="139"
              y="90"
              textAnchor="middle"
              fontFamily="var(--font-wm-mono)"
              fontSize="11"
              fill="#1f1f1f"
            >
              scores = (q · K^T) / sqrt(d)
            </text>

            <line
              x1="139"
              y1="104"
              x2="139"
              y2="122"
              stroke="#1f1f1f"
              strokeWidth="1.3"
            />

            <rect
              x="36"
              y="124"
              width="206"
              height="34"
              rx="5"
              fill="#eef5ff"
              stroke="#1a66cc"
            />
            <text
              x="139"
              y="145"
              textAnchor="middle"
              fontFamily="var(--font-wm-mono)"
              fontSize="11"
              fill="#1a66cc"
            >
              out = softmax(scores) · V
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        PyTorch picked a long-sequence Flash/CUTLASS kernel tiled at 64 x 64 for a 3-token context window. Computing the 1-to-3 key attention directly cuts attention from 508 ms to about 3 ms with the same math.
      </figcaption>
    </figure>
  );
}

export function KvCacheDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 198"
          role="img"
          aria-label="KV cache reuse across rollout steps 1, 2, and 3 compared to recomputing every token"
        >
          {/* Left: Baseline recompute */}
          <text
            x="24"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Without KV cache (recomputes history)
          </text>
          <g transform="translate(24, 42)" fontFamily="var(--font-wm-mono)" fontSize="11">
            {[
              { step: "Step 1", toks: ["t1"] },
              { step: "Step 2", toks: ["t1", "t2"] },
              { step: "Step 3", toks: ["t1", "t2", "t3"] },
            ].map((row, rIdx) => (
              <g key={row.step} transform={`translate(0, ${rIdx * 46})`}>
                <text x="0" y="21" fill="#6b6b6b">
                  {row.step}
                </text>
                {row.toks.map((t, tIdx) => (
                  <g key={t} transform={`translate(${66 + tIdx * 76}, 2)`}>
                    <rect
                      x="0"
                      y="0"
                      width="66"
                      height="28"
                      rx="4"
                      fill="#fff4ef"
                      stroke="#d95b26"
                    />
                    <text x="33" y="18" textAnchor="middle" fill="#d95b26">
                      K,V({t})
                    </text>
                  </g>
                ))}
              </g>
            ))}
            <text x="66" y="144" fill="#6b6b6b" fontSize="10.5">
              6 token projections per 3-step window
            </text>
          </g>

          {/* Vertical divider */}
          <line x1="378" y1="16" x2="378" y2="184" stroke="#ececec" strokeWidth="1" />

          {/* Right: KV Cache reuse */}
          <text
            x="404"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            With KV cache (compute each step once)
          </text>
          <g transform="translate(404, 42)" fontFamily="var(--font-wm-mono)" fontSize="11">
            {/* Step 1 */}
            <text x="0" y="21" fill="#6b6b6b">
              Step 1
            </text>
            <rect
              x="66"
              y="2"
              width="74"
              height="28"
              rx="4"
              fill="#eef5ff"
              stroke="#1a66cc"
              className="wm-anim-pulse"
            />
            <text x="103" y="20" textAnchor="middle" fill="#1a66cc">
              new t1
            </text>

            {/* Reuse arrows down */}
            <line
              x1="103"
              y1="30"
              x2="103"
              y2="48"
              stroke="#0f766e"
              strokeWidth="1.4"
              className="wm-anim-flow"
            />

            {/* Step 2 */}
            <text x="0" y="67" fill="#6b6b6b">
              Step 2
            </text>
            <rect
              x="66"
              y="48"
              width="74"
              height="28"
              rx="4"
              fill="#edfaf7"
              stroke="#0f766e"
              strokeDasharray="3 2"
            />
            <text x="103" y="66" textAnchor="middle" fill="#0f766e">
              cache t1
            </text>
            <rect
              x="150"
              y="48"
              width="74"
              height="28"
              rx="4"
              fill="#eef5ff"
              stroke="#1a66cc"
              className="wm-anim-pulse-d1"
            />
            <text x="187" y="66" textAnchor="middle" fill="#1a66cc">
              new t2
            </text>

            {/* Reuse arrows down */}
            <line
              x1="103"
              y1="76"
              x2="103"
              y2="94"
              stroke="#0f766e"
              strokeWidth="1.4"
              className="wm-anim-flow"
            />
            <line
              x1="187"
              y1="76"
              x2="187"
              y2="94"
              stroke="#0f766e"
              strokeWidth="1.4"
              className="wm-anim-flow"
            />

            {/* Step 3 */}
            <text x="0" y="113" fill="#6b6b6b">
              Step 3
            </text>
            <rect
              x="66"
              y="94"
              width="74"
              height="28"
              rx="4"
              fill="#edfaf7"
              stroke="#0f766e"
              strokeDasharray="3 2"
            />
            <text x="103" y="112" textAnchor="middle" fill="#0f766e">
              cache t1
            </text>
            <rect
              x="150"
              y="94"
              width="74"
              height="28"
              rx="4"
              fill="#edfaf7"
              stroke="#0f766e"
              strokeDasharray="3 2"
            />
            <text x="187" y="112" textAnchor="middle" fill="#0f766e">
              cache t2
            </text>
            <rect
              x="234"
              y="94"
              width="74"
              height="28"
              rx="4"
              fill="#eef5ff"
              stroke="#1a66cc"
              className="wm-anim-pulse-d2"
            />
            <text x="271" y="112" textAnchor="middle" fill="#1a66cc">
              new t3
            </text>

            <text x="66" y="144" fill="#0f766e" fontSize="10.5">
              3 token projections + cache reads (same output)
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        For the growing prefix (depths 0 to 2), each latent state is projected into K and V once and reused at the next step. At depths 3 and 4, the 3-frame window slides forward, changing token positions.
      </figcaption>
    </figure>
  );
}

export function CudaGraphDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 206"
          role="img"
          aria-label="CPU-bound individual kernel launches compared to capturing all 30 CEM rounds into one CUDA Graph"
        >
          {/* Top track: Without full-loop CUDA Graph */}
          <text
            x="24"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Short attention + KV cache without full-loop CUDA Graph (only 1.1x)
          </text>
          <text
            x="24"
            y="56"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#6b6b6b"
          >
            CPU
          </text>
          <text
            x="24"
            y="84"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#6b6b6b"
          >
            GPU
          </text>

          {/* CPU launch ticks & GPU tiny kernels with idle gaps */}
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((i) => {
            const x = 66 + i * 54;
            return (
              <g key={i}>
                <rect x={x} y="43" width="24" height="16" rx="3" fill="#e5e7eb" />
                <line
                  x1={x + 12}
                  y1="59"
                  x2={x + 18}
                  y2="71"
                  stroke="#999999"
                  strokeWidth="1"
                />
                <rect x={x + 12} y="71" width="18" height="16" rx="3" fill="#d95b26" />
              </g>
            );
          })}
          {/* Moving scan marker */}
          <rect
            x="66"
            y="40"
            width="4"
            height="50"
            rx="2"
            fill="#d95b26"
            className="wm-anim-scan"
          />
          <text
            x="726"
            y="83"
            textAnchor="end"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#d95b26"
          >
            CPU launch gaps
          </text>

          {/* Divider */}
          <line x1="24" y1="108" x2="756" y2="108" stroke="#ececec" />

          {/* Bottom track: One CUDA Graph for all 30 rounds */}
          <text
            x="24"
            y="132"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Whole-loop CUDA Graph: all 30 CEM rounds in 1 launch (2.54x · 354.1 ms)
          </text>
          <text
            x="24"
            y="160"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#6b6b6b"
          >
            CPU
          </text>
          <text
            x="24"
            y="186"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#6b6b6b"
          >
            GPU
          </text>

          {/* Single CPU launch */}
          <rect x="66" y="147" width="54" height="16" rx="3" fill="#1f1f1f" />
          <text
            x="93"
            y="159"
            textAnchor="middle"
            fontFamily="var(--font-wm-mono)"
            fontSize="9.5"
            fill="#ffffff"
          >
            1 launch
          </text>
          <line x1="93" y1="163" x2="93" y2="173" stroke="#1a66cc" strokeWidth="1.5" />

          {/* Packed GPU bar */}
          <rect
            x="66"
            y="173"
            width="472"
            height="18"
            rx="4"
            fill="#eef5ff"
            stroke="#1a66cc"
          />
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((i) => (
            <rect
              key={i}
              x={70 + i * 31}
              y="176"
              width="28"
              height="12"
              rx="2"
              fill="#1a66cc"
              opacity={0.72 + (i % 3) * 0.08}
            />
          ))}
          {/* Smooth execution sweep */}
          <rect
            x="68"
            y="174"
            width="16"
            height="16"
            rx="2"
            fill="#ffffff"
            opacity="0.55"
            className="wm-anim-sweep"
          />
          <text
            x="552"
            y="186"
            fontFamily="var(--font-wm-mono)"
            fontSize="10.5"
            fill="#1a66cc"
          >
            rounds 1 .. 30 back-to-back on GPU
          </text>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        Once attention shrank, the GPU ran thousands of tiny kernels and stalled waiting on Python and CPU launches. Capturing the full 30-round CEM loop into one CUDA Graph cut latency from 901.1 ms to 354.1 ms with zero change to the plans.
      </figcaption>
    </figure>
  );
}

export function FlatVsTreeDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 232"
          role="img"
          aria-label="Flat CEM with 1,500 independent evaluations per round versus TreeCEM shared-prefix search tree with 480 evaluations per round"
        >
          {/* Left: Flat CEM */}
          <text
            x="24"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Flat CEM: 1,500 nodes / round
          </text>
          <text
            x="24"
            y="42"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#6b6b6b"
          >
            300 parallel chains · no shared prefixes
          </text>

          <g transform="translate(24, 62)">
            {[0, 1, 2, 3, 4].map((row) => {
              const y = row * 28 + 12;
              return (
                <g key={row}>
                  <line
                    x1="16"
                    y1={y}
                    x2="286"
                    y2={y}
                    stroke="#d9d9d9"
                    strokeWidth="1.2"
                  />
                  {[0, 1, 2, 3, 4].map((col) => (
                    <circle
                      key={col}
                      cx={16 + col * 68}
                      cy={y}
                      r="5"
                      fill="#94a3b8"
                    />
                  ))}
                </g>
              );
            })}
            {[0, 1, 2, 3, 4].map((col) => (
              <text
                key={col}
                x={16 + col * 68}
                y="150"
                textAnchor="middle"
                fontFamily="var(--font-wm-mono)"
                fontSize="10.5"
                fill="#6b6b6b"
              >
                300
              </text>
            ))}
          </g>

          {/* Divider */}
          <line x1="364" y1="16" x2="364" y2="216" stroke="#ececec" />

          {/* Right: TreeCEM */}
          <text
            x="392"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13.5"
            fontWeight="600"
            fill="#1f1f1f"
          >
            TreeCEM: 480 nodes / round (-68% work)
          </text>
          <text
            x="392"
            y="42"
            fontFamily="var(--font-wm-mono)"
            fontSize="11"
            fill="#1a66cc"
          >
            30 → 30 → 60 → 60 → 300 leaves scored
          </text>

          <g transform="translate(392, 62)">
            {/* Depth 0 -> Depth 1 (1-to-1, 30 groups) */}
            <line
              x1="28"
              y1="68"
              x2="108"
              y2="68"
              stroke="#1a66cc"
              strokeWidth="2"
              className="wm-anim-flow"
            />

            {/* Depth 1 -> Depth 2 (1-to-2 split -> 60) */}
            <path
              d="M 108 68 C 142 68, 148 36, 188 36"
              fill="none"
              stroke="#1a66cc"
              strokeWidth="1.8"
              className="wm-anim-flow"
            />
            <path
              d="M 108 68 C 142 68, 148 100, 188 100"
              fill="none"
              stroke="#1a66cc"
              strokeWidth="1.8"
              className="wm-anim-flow"
            />

            {/* Depth 2 -> Depth 3 (1-to-1 -> 60) */}
            <line
              x1="188"
              y1="36"
              x2="268"
              y2="36"
              stroke="#1a66cc"
              strokeWidth="1.8"
              className="wm-anim-flow"
            />
            <line
              x1="188"
              y1="100"
              x2="268"
              y2="100"
              stroke="#1a66cc"
              strokeWidth="1.8"
              className="wm-anim-flow"
            />

            {/* Depth 3 -> Depth 4 (1-to-5 split -> 300 leaves) */}
            {[8, 22, 36, 50, 64].map((ly) => (
              <path
                key={`top-${ly}`}
                d={`M 268 36 C 304 36, 314 ${ly}, 348 ${ly}`}
                fill="none"
                stroke="#0f766e"
                strokeWidth="1.3"
                opacity="0.8"
              />
            ))}
            {[74, 88, 102, 116, 130].map((ly) => (
              <path
                key={`bot-${ly}`}
                d={`M 268 100 C 304 100, 314 ${ly}, 348 ${ly}`}
                fill="none"
                stroke="#0f766e"
                strokeWidth="1.3"
                opacity="0.8"
              />
            ))}

            {/* Nodes */}
            <circle cx="28" cy="68" r="9" fill="#1a66cc" className="wm-anim-pulse" />
            <circle cx="108" cy="68" r="9" fill="#1a66cc" className="wm-anim-pulse-d1" />
            <circle cx="188" cy="36" r="8" fill="#1a66cc" className="wm-anim-pulse-d2" />
            <circle cx="188" cy="100" r="8" fill="#1a66cc" className="wm-anim-pulse-d2" />
            <circle cx="268" cy="36" r="8" fill="#1a66cc" className="wm-anim-pulse-d3" />
            <circle cx="268" cy="100" r="8" fill="#1a66cc" className="wm-anim-pulse-d3" />
            {[8, 22, 36, 50, 64, 74, 88, 102, 116, 130].map((ly) => (
              <circle key={ly} cx="348" cy={ly} r="4.5" fill="#0f766e" />
            ))}

            {/* Depth labels */}
            {[
              { x: 28, top: "d0", cnt: "30" },
              { x: 108, top: "d1", cnt: "30" },
              { x: 188, top: "d2", cnt: "60" },
              { x: 268, top: "d3", cnt: "60" },
              { x: 348, top: "d4", cnt: "300" },
            ].map((lbl) => (
              <g key={lbl.top}>
                <text
                  x={lbl.x}
                  y="148"
                  textAnchor="middle"
                  fontFamily="var(--font-wm-mono)"
                  fontSize="10.5"
                  fontWeight="600"
                  fill="#1f1f1f"
                >
                  {lbl.cnt}
                </text>
                <text
                  x={lbl.x}
                  y="162"
                  textAnchor="middle"
                  fontFamily="var(--font-wm-mono)"
                  fontSize="9.5"
                  fill="#6b6b6b"
                >
                  {lbl.top}
                </text>
              </g>
            ))}
          </g>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        One group of 10 plans shares steps 0 and 1, splits into 2 sub-branches at steps 2 and 3, and fans out into 5 final moves. Across 30 groups, we still score 300 complete plans at the leaves while running 480 nodes instead of 1,500.
      </figcaption>
    </figure>
  );
}

export function ConditioningAndMergeDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 226"
          role="img"
          aria-label="Two graph-level merges: I01 projects 480 unique actions once per round, and I04/I32 merge 120 parent rows and 300 leaf rows into one 420-row path at depth 4"
        >
          {/* Top row: I01 Shared Conditioning */}
          <text
            x="24"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Step I01 · Shared action conditioning (153.2 → 135.7 ms)
          </text>
          <g transform="translate(24, 38)" fontFamily="var(--font-wm-mono)" fontSize="11">
            <rect x="0" y="6" width="166" height="44" rx="5" fill="#fafafa" stroke="#d9d9d9" />
            <text x="83" y="25" textAnchor="middle" fill="#1f1f1f" fontWeight="600">
              480 unique actions
            </text>
            <text x="83" y="41" textAnchor="middle" fill="#6b6b6b" fontSize="10">
              not 720 repeated rows
            </text>

            <line
              x1="166"
              y1="28"
              x2="230"
              y2="28"
              stroke="#1a66cc"
              strokeWidth="1.6"
              className="wm-anim-flow"
            />

            <rect x="234" y="6" width="212" height="44" rx="5" fill="#eef5ff" stroke="#1a66cc" />
            <text x="340" y="25" textAnchor="middle" fill="#1a66cc" fontWeight="600">
              One batched GEMM / round
            </text>
            <text x="340" y="41" textAnchor="middle" fill="#4a4a4a" fontSize="10">
              AdaLN scale/shift for all 6 layers
            </text>

            <line
              x1="446"
              y1="28"
              x2="510"
              y2="28"
              stroke="#1a66cc"
              strokeWidth="1.6"
              className="wm-anim-flow"
            />

            <rect x="514" y="6" width="214" height="44" rx="5" fill="#fafafa" stroke="#d9d9d9" />
            <text x="621" y="25" textAnchor="middle" fill="#1f1f1f" fontWeight="600">
              Gather by flat index (I21)
            </text>
            <text x="621" y="41" textAnchor="middle" fill="#0f766e" fontSize="10">
              1.13x faster, same plans
            </text>
          </g>

          {/* Horizontal rule */}
          <line x1="24" y1="108" x2="756" y2="108" stroke="#ececec" />

          {/* Bottom row: I04 / I28 / I32 Depth-4 Merge */}
          <text
            x="24"
            y="132"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Steps I04, I28, I32 · Merged depth-4 path (127.6 → 118.0 ms)
          </text>
          <g transform="translate(24, 146)" fontFamily="var(--font-wm-mono)" fontSize="11">
            <rect x="0" y="0" width="194" height="28" rx="4" fill="#fafafa" stroke="#d9d9d9" />
            <text x="97" y="18" textAnchor="middle" fill="#1f1f1f">
              60 parents x 2 slots = 120
            </text>

            <rect x="0" y="36" width="194" height="28" rx="4" fill="#fafafa" stroke="#d9d9d9" />
            <text x="97" y="54" textAnchor="middle" fill="#1f1f1f">
              300 leaves x 1 slot = 300
            </text>

            {/* Converge into 420-row merged GEMM */}
            <path
              d="M 194 14 L 258 32 M 194 50 L 258 32"
              stroke="#0f766e"
              strokeWidth="1.6"
              className="wm-anim-flow"
              fill="none"
            />

            <rect x="262" y="8" width="232" height="48" rx="5" fill="#edfaf7" stroke="#0f766e" />
            <text x="378" y="28" textAnchor="middle" fill="#0f766e" fontWeight="600">
              Single 420-row GEMM &amp; residual
            </text>
            <text x="378" y="45" textAnchor="middle" fill="#4a4a4a" fontSize="10">
              avoids 900-row flat expansion + 22 ops
            </text>

            <line
              x1="494"
              y1="32"
              x2="554"
              y2="32"
              stroke="#0f766e"
              strokeWidth="1.6"
              className="wm-anim-flow"
            />

            <rect x="558" y="8" width="170" height="48" rx="5" fill="#fafafa" stroke="#d9d9d9" />
            <text x="643" y="28" textAnchor="middle" fill="#1f1f1f" fontWeight="600">
              Split-KV attention
            </text>
            <text x="643" y="45" textAnchor="middle" fill="#6b6b6b" fontSize="10">
              300 leaf costs scored
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        Two graph reorganizations that make the GPU work on bigger, cleaner batches without touching the math. Both planners in our repository include these passes.
      </figcaption>
    </figure>
  );
}

export function L2PinningDiagram() {
  return (
    <figure className="wm-figure wm-wide">
      <div className="wm-diagram-card">
        <svg
          className="wm-diagram-svg"
          viewBox="0 0 780 182"
          role="img"
          aria-label="L2 cache eviction between depth 4 and depth 0 compared to persisting 27 MiB of depth-0 weights in L2"
        >
          {/* Left: Cold L2 at Depth 0 */}
          <text
            x="24"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            Before I45: Depth 4 evicts L2 cache (~116 µs stall/round)
          </text>
          <g transform="translate(24, 42)" fontFamily="var(--font-wm-mono)" fontSize="10.5">
            <rect x="0" y="8" width="320" height="58" rx="6" fill="#fafafa" stroke="#d9d9d9" />
            <text x="12" y="26" fill="#6b6b6b">
              L4 L2 Cache (48 MiB)
            </text>
            <rect
              x="12"
              y="34"
              width="296"
              height="22"
              rx="4"
              fill="#fff4ef"
              stroke="#d95b26"
              className="wm-anim-evict"
            />
            <text x="160" y="49" textAnchor="middle" fill="#d95b26">
              Depth-4 activations sweep out Depth-0 weights
            </text>

            <text x="0" y="92" fill="#d95b26">
              Next round starts cold → Depth 0 reloads weights from DRAM
            </text>
            <text x="0" y="110" fill="#6b6b6b">
              97.8 ms / call
            </text>
          </g>

          {/* Divider */}
          <line x1="382" y1="16" x2="382" y2="164" stroke="#ececec" />

          {/* Right: 27 MiB Persisting L2 Window */}
          <text
            x="408"
            y="24"
            fontFamily="var(--font-wm-sans)"
            fontSize="13"
            fontWeight="600"
            fill="#1f1f1f"
          >
            After I45: 27 MiB persisting L2 window (93.1 ms)
          </text>
          <g transform="translate(408, 42)" fontFamily="var(--font-wm-mono)" fontSize="10.5">
            <rect x="0" y="8" width="344" height="58" rx="6" fill="#fafafa" stroke="#d9d9d9" />
            <text x="12" y="26" fill="#6b6b6b">
              L4 L2 Cache (48 MiB)
            </text>
            <rect
              x="12"
              y="34"
              width="192"
              height="22"
              rx="4"
              fill="#eef5ff"
              stroke="#1a66cc"
            />
            <text x="108" y="49" textAnchor="middle" fill="#1a66cc" fontWeight="600">
              27 MiB pinned (Depth-0 W)
            </text>
            <rect
              x="210"
              y="34"
              width="122"
              height="22"
              rx="4"
              fill="#f3f5f7"
              stroke="#94a3b8"
            />
            <text x="271" y="49" textAnchor="middle" fill="#475569">
              21 MiB streaming
            </text>

            <text x="0" y="92" fill="#0f766e">
              Depth-0 weights stay hot across all 30 rounds (-5% latency)
            </text>
            <text x="0" y="110" fill="#6b6b6b">
              93.1 ms / call (batch 1 only; disabled at batch &gt; 1 in T24)
            </text>
          </g>
        </svg>
      </div>
      <figcaption className="wm-figcaption">
        Using CUDA persisting L2 access policy windows, we reserved 27 MiB of the L4&apos;s 48 MiB L2 cache for early-depth weights. Pinning 30 or 33 MiB gave no further gain, and pinning hurt batch 16 by 4%, so our serving planner turns it off above batch size 1.
      </figcaption>
    </figure>
  );
}
