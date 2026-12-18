import Link from "next/link";
import {
  BenchmarkExplorer,
  KernelProfileInspector,
  RejectedIdeasLog,
  SearchTreeVisualizer,
  StartupBreakEvenCalculator,
} from "./components/InteractiveVisuals";
import { OTHER_HARDWARE_ROWS, QUALITY_ROWS } from "./data";

const REPO_URL = "https://github.com/Samarth2709/treecem";
const DASHBOARD_URL =
  "https://github.com/Samarth2709/treecem/blob/main/results/dashboard/README.md";
const REPORT_URL =
  "https://github.com/Samarth2709/treecem/blob/main/deliverables/Team25_HPML_Final_Report.pdf";
const HISTORY_URL =
  "https://github.com/Samarth2709/treecem/blob/main/docs/optimization-history.md";

const TOC_ITEMS = [
  { id: "wait", label: "1. The 0.9-second wait" },
  { id: "profile", label: "2. What Nsight showed" },
  { id: "tree", label: "3. Shared prefix tree" },
  { id: "kernels", label: "4. Narrow kernels and BF16" },
  { id: "warmup", label: "5. The warm-up bill" },
  { id: "batching", label: "6. Serving 8 requests at 72 W" },
  { id: "failures", label: "7. Speedups we rejected" },
  { id: "hardware", label: "8. Other GPUs and FPGA study" },
  { id: "reproduce", label: "9. Reproducing the runs" },
];

export default function WorldModelArticlePage() {
  return (
    <>
      <header className="wm-topbar">
        <div className="wm-topbar-inner">
          <Link href="/" className="wm-brand">
            <span>samarthkumbla.com</span>
            <span className="wm-brand-sep">/</span>
            <span className="wm-brand-tag">worldmodel</span>
          </Link>
          <nav className="wm-nav-links" aria-label="External resources">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
            <a href={DASHBOARD_URL} target="_blank" rel="noopener noreferrer">
              Dashboard
            </a>
            <a href={REPORT_URL} target="_blank" rel="noopener noreferrer">
              Report PDF
            </a>
          </nav>
        </div>
      </header>

      <div className="wm-shell">
        <aside className="wm-toc" aria-label="Table of contents">
          <p className="wm-toc-title">On this page</p>
          <ol>
            {TOC_ITEMS.map((item) => (
              <li key={item.id}>
                <a href={`#${item.id}`}>{item.label}</a>
              </li>
            ))}
          </ol>
        </aside>

        <article className="wm-article">
          <p className="wm-eyebrow">
            COMS E6998 High Performance Machine Learning · Columbia University · Team 25
          </p>
          <h1 className="wm-title">
            Why Planning With a World Model Took 901 ms, and How We Got It Down to 56 ms
          </h1>
          <p className="wm-subtitle">
            Notes from profiling LeWorldModel on an NVIDIA L4, turning 300 flat rollouts into a shared prefix tree, writing custom narrow FP32 CUDA kernels, and catching fast configs that quietly broke PushT control.
          </p>

          <div className="wm-meta-row">
            <span>
              Samarth Kumbla, Sayem Kamal, Jivin Yalamanchili, and Samay Lakhani
            </span>
            <span>·</span>
            <span>December 18, 2026</span>
          </div>

          <div className="wm-link-row">
            <a
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-pill-link primary"
            >
              View code on GitHub
            </a>
            <a
              href={DASHBOARD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-pill-link"
            >
              Experiment dashboard
            </a>
            <a
              href={REPORT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-pill-link"
            >
              IEEE report (PDF)
            </a>
            <a
              href={HISTORY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-pill-link"
            >
              All 91 experiment steps
            </a>
          </div>

          <div className="wm-stats-grid">
            <div className="wm-stat-card">
              <div className="wm-stat-val blue">901 → 93 ms</div>
              <div className="wm-stat-label">
                9.7x faster single call in strict FP32 on one L4 (I45)
              </div>
            </div>
            <div className="wm-stat-card">
              <div className="wm-stat-val teal">878 → 56 ms</div>
              <div className="wm-stat-label">
                15.6x faster in mixed BF16 on the matched Dec 16 run
              </div>
            </div>
            <div className="wm-stat-card">
              <div className="wm-stat-val">13.55 calls/s</div>
              <div className="wm-stat-label">
                12.1x batch-8 throughput; energy drops from 62.9 J to 5.2 J/call
              </div>
            </div>
            <div className="wm-stat-card">
              <div className="wm-stat-val">196 vs. 198</div>
              <div className="wm-stat-label">
                PushT successes out of 288 trials (200/288 in BF16)
              </div>
            </div>
          </div>

          <h2 id="wait">1. The 0.9-second wait before every move</h2>
          <p>
            A learned world model lets a robot test candidate action sequences inside a neural simulator before touching the physical world. In{" "}
            <a
              href="https://github.com/lucas-maes/le-wm"
              target="_blank"
              rel="noopener noreferrer"
            >
              LeWorldModel
            </a>{" "}
            (LeWM) on the PushT benchmark, the robot looks at two 224x224 RGB frames (its current view and a target pose where a gray T-shaped block matches a green outline), encodes both into 192-dimensional latent vectors, and runs Cross-Entropy Method (CEM) search to pick the next 25 low-level movement commands.
          </p>
          <p>
            The model itself is small: the released PushT checkpoint (
            <code>quentinll/lewm-pusht</code>) is 72 MB, and its predictor is a six-layer transformer with a three-frame context window. Even so, one planning call took about 0.9 seconds on an NVIDIA L4 GPU with <code>torch.compile</code> enabled in FP32. Each round scores 300 candidate plans across 5 latent steps (grouping 5 two-dimensional commands per step), keeps the 30 best elites, updates a Gaussian over action sequences, and repeats for 30 rounds. That adds up to 45,000 candidate-step evaluations per move.
          </p>
          <p>
            We kept the pretrained weights untouched and kept the full 30-round, 300-candidate budget. Every timing number below wraps the complete request from preprocessed CPU tensors through host-to-device staging, both image encodings, all 30 search rounds, and the transfer of the winning plan back to the CPU, bracketed by explicit CUDA synchronization.
          </p>

          <figure className="wm-figure">
            <div className="wm-video-wrap">
              <video
                className="wm-video"
                src="/worldmodel/treecem-pusht-demo.mp4"
                controls
                autoPlay
                loop
                muted
                playsInline
              />
            </div>
            <figcaption className="wm-figcaption">
              Side-by-side PushT rollout using recorded NVIDIA L4 FP32 timings: compiled baseline at 901 ms per planning call (left) versus TreeCEM I45 at 93 ms per call (right). TreeCEM reaches the green target pose in 0.47 s while the baseline is still planning move 2 of 5.
            </figcaption>
          </figure>

          <h2 id="profile">2. What Nsight showed</h2>
          <p>
            Before touching any code, we captured an Nsight Systems trace of two full compiled-FP32 requests on the L4. Search took 846.4 ms of an 861.0 ms request (98.3%). Encoding both 224x224 images took 14.1 ms (1.6%). Even deleting the vision encoder completely would still leave an 846 ms wait.
          </p>
          <p>
            Inside search, a single attention kernel (
            <code>fmha_cutlassF_f32_aligned_64x64_rf_sm80</code>) accounted for 507.6 ms, or 60% of total GPU time across 924 launches per call. Every round was running full attention over the exact same early prefix tokens for all 300 trajectories. Once we removed that repetition with a prefix tree, the profile flipped completely: GPU time dropped from 846.4 ms to 132.7 ms, and the workload broke apart into 5,480 short kernels averaging 7.6 us each.
          </p>

          <KernelProfileInspector />

          <p>
            Nsight Compute on one round of the tree (548 kernels) explained why the GPU still felt slow. Against the L4 ceiling of 30.3 TFLOP/s FP32 and 300 GB/s DRAM bandwidth, the whole round averaged 3.60 TFLOP/s, 137 GB/s DRAM, 25% SM busy, and 27% occupancy. A separate 10-microsecond Nsight sampling trace across 60 search rounds measured a median DRAM bandwidth of 46.1 GB/s, or 15.4% of peak. Neither memory bandwidth nor FP32 compute was saturated. The GPU spent most of its time paying fixed launch, scheduling, and narrow-tile overhead thousands of times per call.
          </p>

          <h2 id="tree">3. Turning 300 rollouts into a shared prefix tree</h2>
          <p>
            We split the first big jump into two separate steps so we could tell how much came from better GPU execution and how much came from changing what the planner searches.
          </p>
          <p>
            First, we kept the exact flat 300-path CEM proposals, cached the growing KV prefix across early rollout steps, skipped unused intermediate outputs, and captured all 30 rounds inside a single CUDA Graph. On the December 11 L4 benchmark (scenes 12 and 20 pooled), median latency fell from 901.1 ms to 354.1 ms (2.54x). Because the search math stayed identical, closed-loop PushT outcomes matched the original eager planner on every single trial: 198 successes and 90 failures out of 288, with 0 gained and 0 lost.
          </p>
          <p>
            Second, we changed the proposal layout into a shared-prefix tree (TreeCEM). Instead of sampling 300 independent sequences from step 0, candidates share early actions and branch across five depths: 30, 30, 60, 60, and 300 unique nodes. One round now evaluates 480 nodes instead of 1,500 (68% fewer evaluations) while still ranking 300 complete five-step plans at the leaves. That dropped latency from 354.1 ms to 154.8 ms (5.82x over the compiled baseline).
          </p>

          <SearchTreeVisualizer />

          <p>
            Once the three-frame context window fills up at depth 2 and slides at depths 3 and 4, earlier cached keys and values change position and can no longer be reused verbatim. Even there, the tree structure helps: at depth 4, two of the three window slots come from the 60 parent nodes (120 rows) and only one slot comes from the 300 child leaves.
          </p>

          <h2 id="kernels">4. Squeezing another 1.60x out of strict FP32, and 2.66x with BF16</h2>
          <p>
            After the prefix tree reached ~153 ms, we ran 60 numbered single-call experiments (<code>I01</code> through <code>I60</code>) on L4 GPUs in strict FP32 (TF32 disabled), checking every accepted step against an independent tree reference with a <code>1e-5</code> action tolerance.
          </p>
          <p>
            Three portable graph changes came first, and all three live in both the compact root planner and the full <code>lewm/</code> stack. First, hoisting action conditioning (<code>I01</code>, 153.2 to 135.7 ms) projects the 480 unique action blocks once per round instead of repeating them across 720 input rows, then gathers them into the six transformer layers for a 1.13x step gain. Next, batching observation and goal frames into one CUDA-graphed encoder call (<code>I02</code>, 135.7 to 127.6 ms) reclaimed another 6% once search got short enough for the 14 ms vision encoder to matter, with identical outputs across 576 calls. Finally, at depth 4, packing the 120 parent rows and 300 child rows into one 420-row matrix multiply and residual stream (<code>I04</code>, <code>I28</code>, <code>I32</code>, 127.6 to 118.0 ms) gave the GPU wider tiles and eliminated dozens of small normalization and add kernels.
          </p>
          <p>
            In the full <code>lewm/</code> planner, we pushed strict FP32 further with L4-specific kernel work. Standard cuBLASLt kernels pay a ~7 us floor on 30-row and 60-row matrices at depths 0 through 2. We wrote custom strict-FP32 narrow linear CUDA kernels (<code>narrow_linear_kernel</code> and a 3-to-4-stage <code>cp.async</code> pipelined <code>narrow_linear_async_kernel</code>) with fused exact GELU, added a Triton short-attention kernel (<code>I16</code>) that reads split K/V caches without copying them into contiguous buffers, and skipped depth-0 Q projection and attention completely (<code>I20</code>) since single-key attention always returns V. That block of work cut latency from 118.0 ms to 97.8 ms, dropping total GPU launches per request from 16,899 in the former tree trace to 7,569, and cutting memory copies and fills from 554 to 40.
          </p>
          <p>
            One stubborn stall remained at the start of every round: depth 4 swept the L2 cache, so depth 0 lost about 116 us per round to cold L2 misses. Pinning 27 MiB of the first-used depth-0 weights in a persisting L2 window (<code>I45</code>) trimmed another 5%, landing at <strong>93.1 ms</strong> in the independent L4 benchmark (9.7x over 901.1 ms). Pinning 30 or 33 MiB gave zero extra gain.
          </p>
          <p>
            Finally, we tested how much faster the portable planner runs if we relax strict FP32. In mixed BF16, we moved the transformer matrix multiplies to BF16 while keeping the action encoder, prediction head, latent distance costs, and CEM updates in FP32. In a single-process December 16 comparison on one L4 (30 shuffled sets on scenes 12, 6, and 20), scene 12 median latency fell from 877.76 ms (compiled FP32) to 149.69 ms (public tree), 115.32 ms (FP32 replay), and <strong>56.34 ms</strong> (BF16 replay, 15.58x faster than compiled FP32 and 2.66x faster than the public tree).
          </p>

          <BenchmarkExplorer />

          <h2 id="warmup">5. The warm-up bill</h2>
          <p>
            Fast steady-state numbers hide a real startup cost. Capturing CUDA Graphs and compiling kernels in a cold container took 88.0 s for compiled FP32, 135.8 s for the public tree, 206.3 s for FP32 replay, and 213.2 s for BF16 replay. By contrast, eager FP32 returned its first plan in 1.35 s.
          </p>
          <p>
            A resident robot controller pays that cost once at boot and runs thousands of planning calls afterward. A short offline evaluation script that plans 40 times and exits will lose time if it compiles from scratch. With a warm compiler cache on the same machine, FP32 startup dropped to 33.0 s for the public tree and 74.9 s for FP32 replay, though we did not run a controlled cache-isolation sweep across every planner.
          </p>

          <StartupBreakEvenCalculator />

          <h2 id="batching">6. Serving 8 requests at the 72 W wall</h2>
          <p>
            A single planning call still leaves much of an L4 idle. We built a batched planner (<code>T01</code> through <code>T31</code>) that serves 8 independent requests together, each with its own images, random seed, and CEM distribution.
          </p>
          <p>
            At batch size 8 on scene 12, batch latency dropped from 7,166.2 ms (compiled batch) to 590.6 ms on L4 B (12.13x) and from 7,288.4 ms to 610.0 ms on L4 C (11.95x). Sustained throughput rose from 1.11 to 13.60 calls/s. Because board power stayed pinned near the L4 cap in both runs (70 W vs. 71 W mean), doing 12x more plans per second cut energy per plan from <strong>62.9 J to 5.2 J</strong>, while peak allocated GPU memory dropped from 531 MiB to 505 MiB.
          </p>
          <p>
            Two rules that helped single-call latency actively hurt batches. First, running all 8 requests simultaneously at depth 4 spilled activations out of L2; splitting only depth 4 into groups of 2 requests (<code>T29</code>) while leaving depths 0 through 3 ungrouped (<code>T27</code>) kept data in L2 without starving the SMs. Second, our 27 MiB L2 weight pin slowed batch 16 by 4% (<code>T23</code>), so the serving config switches L2 pinning on only for batch size 1 (<code>T24</code>).
          </p>

          <h2 id="failures">7. Speedups we rejected, and why one tie-swap flips a plan</h2>
          <p>
            Speed only counts if the robot still pushes the T-block onto the target. Before running any comparisons, we fixed an evaluation cohort of 96 distinct PushT starts across 3 solver seeds (288 trials total). An episode succeeds if the agent/block Euclidean position error falls below 20 and the wrapped angle error falls below pi/9 after any command. Recorded expert actions solve 96/96; zero actions solve 0/96.
          </p>
          <p>
            To avoid treating three seeds on the same start state as independent, we paired outcomes by episode and bootstrapped all 96 start states with their three seeds grouped together (10,000 resamples). Any change had to keep the 95% confidence interval lower bound above -7.5 percentage points relative to eager FP32 (198/288).
          </p>

          <div className="wm-table-wrap">
            <table className="wm-table">
              <thead>
                <tr>
                  <th>Policy (288 PushT trials)</th>
                  <th>Precision</th>
                  <th className="num">Rounds</th>
                  <th className="num">Solved</th>
                  <th className="num">Diff (pp)</th>
                  <th>95% CI (pp)</th>
                  <th>Gate</th>
                </tr>
              </thead>
              <tbody>
                {QUALITY_ROWS.map((row) => (
                  <tr key={row.policy}>
                    <td>{row.policy}</td>
                    <td className="mono">{row.precision}</td>
                    <td className="num">{row.rounds}</td>
                    <td className="num">{row.successes}/288</td>
                    <td className="num">{row.diffPp}</td>
                    <td className="mono">{row.ci}</td>
                    <td>
                      <span className={`wm-badge ${row.pass ? "pass" : "fail"}`}>
                        {row.pass ? "Pass" : "Fail"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="wm-callout warn">
            <p>
              <strong>Why a 1e-7 rounding difference can blow up to a 0.62 action error.</strong>{" "}
              During CPU testing, a four-root batch produced an action discrepancy of 0.62064 against the matching single-root plan. On a fresh two-thread run, the exact same implementations agreed to 1.19e-7, and feeding identical cost vectors reproduced every candidate across all 30 rounds. We then deliberately swapped the costs of two near-tied trajectories sitting right across the 30th-vs-31st elite cutoff in round 6 and let the remaining 24 rounds run normally. That single swap reproduced the 0.62064 discrepancy at the exact same action coordinate. Once one borderline trajectory crosses the elite threshold, the Gaussian mean shifts and the next 24 rounds explore a different basin. That is why we enforce both per-root numerical tolerances and closed-loop PushT task checks.
            </p>
          </div>

          <p>
            Most of the 91 experiments in our optimization log were rejected. Some were simply slower than cuBLAS; others were faster on the clock but failed the quality gate or drifted numerically on a second GPU.
          </p>

          <RejectedIdeasLog />

          <h2 id="hardware">8. Beyond one L4: other GPUs and the FPGA side study</h2>
          <p>
            The custom CUDA kernels and L2 pin size are tuned for the NVIDIA L4, but the prefix tree and graph replay carry over to other GPUs. Single-scene portability checks (kept separate from our L4 headline numbers) showed consistent wins across three different architectures:
          </p>

          <div className="wm-table-wrap">
            <table className="wm-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Precision</th>
                  <th>Before</th>
                  <th className="num">Before time</th>
                  <th>After</th>
                  <th className="num">After time</th>
                  <th className="num">Speedup</th>
                </tr>
              </thead>
              <tbody>
                {OTHER_HARDWARE_ROWS.map((row) => (
                  <tr key={row.device}>
                    <td>{row.device}</td>
                    <td className="mono">{row.precision}</td>
                    <td>{row.beforeLabel}</td>
                    <td className="num">{row.beforeMs}</td>
                    <td>{row.afterLabel}</td>
                    <td className="num">{row.afterMs}</td>
                    <td className="num">
                      <span className="wm-badge blue">{row.speedup}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h3>What happened to our original FPGA idea</h3>
          <p>
            Our October project proposal asked whether moving the small autoregressive predictor onto an FPGA while keeping image encoding on a GPU could beat pure GPU execution. We built and verified the RTL predictor in Verilator (15 bit- and cycle-accurate tests passed, 18 of 18 injected arithmetic mutations caught, max difference from PyTorch 3.50e-5) and synthesized it with Yosys targeting an AMD VU47P.
          </p>
          <p>
            Separating the multiply-accumulate array from a narrower time-multiplexed elementwise unit cut per-candidate resources at 16 lanes from 16,204 LUTs and 53 DSPs down to 3,990 LUTs and 24 DSPs (8-bit weights, 16-bit activations, 1.088% relative L2 error across 12 held-out scenes). Packing two 9-bit activations per DSP cut DSPs further to 16 (4,489 LUTs), but raised relative error to 3.992%.
          </p>
          <p>
            At an assumed 250 MHz clock, a 64-lane dual-MAC engine projects 394 ms for search alone, before PCIe transfer or physical place-and-route. That number is a synthesis projection; we did not time the design on a physical board. Once the L4 GPU reached 93 ms in FP32 and 56 ms in BF16, the GPU came out ahead on this workload.
          </p>

          <h2 id="reproduce">9. Choosing a planner and reproducing the numbers</h2>
          <div className="wm-two-col">
            <div className="wm-card">
              <h3>If you need strict FP32</h3>
              <p style={{ fontSize: "14.5px", marginBottom: 0 }}>
                Use the portable FP32 replay planner (115.3 ms, 7.61x) for portability, or the L4-tuned <code>I45</code> stack (93.1 ms, 9.7x) for maximum single-call speed. Both match the public tree on all 196/288 PushT successes. For multi-robot servers, <code>T29</code> at batch 8 delivers 13.55 calls/s at 5.2 J per plan.
              </p>
            </div>
            <div className="wm-card">
              <h3>If your service allows mixed BF16</h3>
              <p style={{ fontSize: "14.5px", marginBottom: 0 }}>
                Use BF16 replay (56.3 ms, 15.58x, 200/288 PushT successes) whenever the process stays resident past ~830 calls. Check individual episodes if specific starts matter: BF16 gained 15 episodes and lost 11 relative to the FP32 tree.
              </p>
            </div>
          </div>

          <p>
            Every table and chart on this page comes from archived raw measurements in{" "}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              github.com/Samarth2709/treecem
            </a>{" "}
            (MIT license). You can verify the saved statistics on any CPU with NumPy, or re-run the December 16 matched benchmark on an NVIDIA GPU:
          </p>

          <pre>
            <code>{`git clone https://github.com/Samarth2709/treecem.git
cd treecem

# Check all reported numbers without a GPU
python scripts/verify_report.py
python scripts/verify_tuning_results.py

# Re-run the matched single-process L4 comparison (requires CUDA 12.8 + PyTorch 2.8)
python experiments.py benchmark --device cuda --scenes 12 6 20 --seed 47 \\
  --warmups 3 --repeats 30 \\
  --configs baseline baseline_compiled optimized_tree_cuda \\
            optimized_tree_fp32_replay optimized_tree_bf16_safe_hoist_merge \\
  --output runs/comparison/benchmark.json`}</code>
          </pre>

          <footer className="wm-footer">
            <p>
              <strong>Team 25 (COMS E6998, Fall 2026, Columbia University):</strong>{" "}
              Sayem Kamal (prefix-tree search, profiling, final repo assembly), Samarth Kumbla (L4 baseline and benchmarking, FP32 kernel tuning, batched serving), Jivin Yalamanchili (BF16 planner, Intel Arc port, independent verification and tests), and Samay Lakhani (precision and round sweeps, cross-hardware checks, initial dashboard).
            </p>
            <p>
              Code released under the MIT License at{" "}
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                github.com/Samarth2709/treecem
              </a>
              . Back to <Link href="/">samarthkumbla.com</Link>.
            </p>
          </footer>
        </article>
      </div>
    </>
  );
}
