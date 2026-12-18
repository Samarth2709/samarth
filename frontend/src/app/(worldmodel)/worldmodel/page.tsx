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
  { id: "warmup", label: "5. Startup time and break-even" },
  { id: "batching", label: "6. Serving 8 requests at 72 W" },
  { id: "failures", label: "7. Speedups we rejected" },
  { id: "hardware", label: "8. Other GPUs and FPGA study" },
  { id: "reproduce", label: "9. Choose a planner and verify" },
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
            How we cut world-model planning from 901 ms to 56 ms on one L4
          </h1>
          <p className="wm-subtitle">
            We profiled LeWorldModel on an NVIDIA L4 and replaced 300 flat rollouts with a search tree. We also wrote narrow CUDA kernels in FP32 and rejected fast configs that broke PushT control.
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
                12.1x batch-8 throughput; energy drops from 62.9 J to 5.2 J
              </div>
            </div>
            <div className="wm-stat-card">
              <div className="wm-stat-val">196 vs. 198</div>
              <div className="wm-stat-label">
                PushT successes out of 288 trials (200/288 in BF16)
              </div>
            </div>
          </div>

          <h2 id="wait">1. The 0.9-second wait before each move</h2>
          <p>
            A learned world model lets a robot test action plans inside a neural simulator before it moves. On the PushT task,{" "}
            <a
              href="https://github.com/lucas-maes/le-wm"
              target="_blank"
              rel="noopener noreferrer"
            >
              LeWorldModel
            </a>{" "}
            (LeWM) reads two 224x224 RGB images: the current view and the goal pose. It encodes both images into 192-dimensional latent vectors. Then it runs Cross-Entropy Method (CEM) search to select the next 25 movement commands.
          </p>
          <p>
            The checkpoint (<code>quentinll/lewm-pusht</code>) is small at 72 MB. Its predictor has six transformer layers and a three-frame context window. Even so, one planning call took about 0.9 seconds on an NVIDIA L4 with <code>torch.compile</code> in FP32. Each round evaluates 300 plans across 5 latent steps (5 two-dimensional commands per step), keeps the 30 best plans, and repeats for 30 rounds. That requires 45,000 candidate-step evaluations per planning call.
          </p>
          <p>
            We kept the pretrained weights unchanged and kept all 30 rounds and 300 candidates. Each timing run measures the full planning call from preprocessed CPU tensors to the returned plan on CPU. That boundary includes host-to-device transfer, both image encodings, all 30 search rounds, output transfer, and CUDA synchronization.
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
              PushT comparison with recorded FP32 timings on one L4: baseline at 901 ms per call (left) and TreeCEM I45 at 93 ms (right). TreeCEM reaches the green target in 0.47 s while the baseline still plans move 2 of 5.
            </figcaption>
          </figure>

          <h2 id="profile">2. What Nsight showed</h2>
          <p>
            Before we changed any code, we traced two compiled FP32 planning calls with Nsight Systems on one L4. Search took 846.4 ms of an 861.0 ms call (98.3%). Image encoding took 14.1 ms (1.6%). Removing the vision encoder would still leave an 846 ms call.
          </p>
          <p>
            Inside search, one attention kernel (<code>fmha_cutlassF_f32_aligned_64x64_rf_sm80</code>) used 507.6 ms, or 60% of GPU time, across 924 launches. Every round calculated attention again on the same early prefix steps for all 300 plans. After we removed that repeated work with a search tree, GPU time fell from 846.4 ms to 132.7 ms. The remaining work split into 5,480 short kernels with an average time of 7.6 us.
          </p>

          <KernelProfileInspector />

          <p>
            Nsight Compute on one tree round (548 kernels) showed why the GPU stayed underused. The L4 peaks at 30.3 TFLOP/s in FP32 and 300 GB/s for DRAM. Our round averaged 3.60 TFLOP/s, 137 GB/s DRAM, 25% SM busy, and 27% occupancy. A separate Nsight trace sampled every 10 us across 60 rounds measured a median DRAM bandwidth of 46.1 GB/s (15.4% of peak). Fixed launch overhead, scheduling overhead, and narrow matrix tiles limited speed.
          </p>

          <h2 id="tree">3. Turning 300 rollouts into a shared prefix tree</h2>
          <p>
            We split the first optimization into two parts. That separation showed how much gain came from GPU execution and how much came from the new search layout.
          </p>
          <p>
            First, we kept the exact 300 flat CEM plans. We cached the growing KV prefix across early steps, skipped unused outputs, and captured all 30 rounds in one CUDA Graph. On the December 11 L4 run (scenes 12 and 20 pooled), median latency fell from 901.1 ms to 354.1 ms (2.54x). Because the search did not change, PushT results matched the eager baseline on all 288 trials: 198 solved, 0 gained, and 0 lost.
          </p>
          <p>
            Second, we changed the 300 plans into a shared-prefix search tree (TreeCEM). Plans share early actions and branch across five depths: 30, 30, 60, 60, and 300 unique nodes. Each round evaluates 480 nodes instead of 1,500 (68% less work) while it still ranks 300 full plans at the leaves. Median latency dropped from 354.1 ms to 154.8 ms (5.82x over the compiled baseline).
          </p>

          <SearchTreeVisualizer />

          <p>
            The three-frame context window fills at depth 2 and shifts at depths 3 and 4. When the window shifts, token positions change, so cached keys and values no longer apply directly. The tree still reduces work at depth 4 because 60 parents supply 120 window rows while 300 leaves supply the third slot.
          </p>

          <h2 id="kernels">4. Narrow kernels in FP32 and mixed BF16</h2>
          <p>
            From the 153 ms search tree, we ran 60 single-call experiments (<code>I01</code> to <code>I60</code>) on L4 GPUs in strict FP32 with TF32 off. Every kept step passed a <code>1e-5</code> action tolerance against an independent tree check.
          </p>
          <p>
            Three portable graph changes came first, and both planners in the repo include them. Step <code>I01</code> (153.2 to 135.7 ms) projects 480 unique action blocks once per round instead of 720 repeated rows, giving 1.13x. Step <code>I02</code> (135.7 to 127.6 ms) runs both images through one CUDA-graphed encoder for another 6%, matching outputs across 576 calls. At depth 4, steps <code>I04</code>, <code>I28</code>, and <code>I32</code> (127.6 to 118.0 ms) combine 120 parent rows and 300 child rows into one 420-row path.
          </p>
          <p>
            In the full <code>lewm/</code> planner, we added kernel work for the L4 in strict FP32. Library kernels in cuBLASLt paid a minimum time near 7 us on narrow 30-row and 60-row matrices at depths 0 to 2. We wrote custom CUDA kernels (<code>narrow_linear_kernel</code> and <code>narrow_linear_async_kernel</code> with 3 to 4 <code>cp.async</code> stages) with fused exact GELU. A Triton attention kernel (<code>I16</code>) reads split K and V caches without copies. At depth 0, step <code>I20</code> skips Q projection and attention because one-key attention outputs V directly. Latency dropped from 118.0 ms to 97.8 ms, kernel launches fell from 16,899 to 7,569, and copies fell from 554 to 40.
          </p>
          <p>
            One cache stall stayed at the start of every round. Depth 4 evicted the L2 cache, so depth 0 lost about 116 us per round to cold L2 misses. Step <code>I45</code> pinned 27 MiB of the first depth-0 weights in a persisting L2 window and trimmed another 5%. Latency reached <strong>93.1 ms</strong> in the independent L4 benchmark (9.7x over 901.1 ms). Pinning 30 or 33 MiB gave no further gain.
          </p>
          <p>
            We also tested mixed BF16 in the portable root planner. We moved transformer matrix multiplies to BF16 and kept the action encoder, prediction head, costs, and CEM updates in FP32. On December 16, we timed all root planners in one process on one L4 (30 shuffled sets on scenes 12, 6, and 20). On scene 12, median latency fell from 877.76 ms (compiled FP32) to 149.69 ms (public tree) and 115.32 ms (FP32 replay). Mixed BF16 reached <strong>56.34 ms</strong>, which is 15.58x faster than compiled FP32 and 2.66x faster than the public tree.
          </p>

          <BenchmarkExplorer />

          <h2 id="warmup">5. Startup time and break-even counts</h2>
          <p>
            Warm latency does not show the cost of the first call. In a cold container, setup took 88.0 s for compiled FP32 and 135.8 s for the public tree. Replay took 206.3 s in FP32 and 213.2 s in BF16. Eager FP32 returned its first plan in 1.35 s.
          </p>
          <p>
            A long-running robot service pays that setup cost once and runs thousands of calls after startup. A short script that runs 40 calls and exits will be slower if it compiles from a cold cache. With a warm compiler cache on the same machine, FP32 startup fell to 33.0 s for the public tree and 74.9 s for FP32 replay. We did not run a controlled cache test across all planners.
          </p>

          <StartupBreakEvenCalculator />

          <h2 id="batching">6. Serving 8 requests at the 72 W power limit</h2>
          <p>
            One planning call leaves much of an L4 idle. We built a batched planner (<code>T01</code> to <code>T31</code>) that serves 8 independent requests at the same time. Each request has its own images, seed, and CEM distribution.
          </p>
          <p>
            At batch size 8 on scene 12, batch time fell from 7,166.2 ms to 590.6 ms on L4 B (12.13x). On L4 C, it fell from 7,288.4 ms to 610.0 ms (11.95x). Sustained throughput increased from 1.11 to 13.60 calls/s. Mean board power stayed near the L4 cap in both runs (70 W vs. 71 W). Because the GPU finished 12x more plans per second at the same power, energy per plan dropped from <strong>62.9 J to 5.2 J</strong>. Peak allocated GPU memory dropped from 531 MiB to 505 MiB.
          </p>
          <p>
            Two single-call choices slowed batches down. Running all 8 requests together at depth 4 spilled activations out of L2 cache. Splitting only depth 4 into groups of 2 requests (<code>T29</code>) while keeping depths 0 to 3 ungrouped (<code>T27</code>) gave the best throughput. The 27 MiB L2 pin also slowed batch 16 by 4% (<code>T23</code>). The serving planner turns L2 pinning on only for batch size 1 (<code>T24</code>).
          </p>

          <h2 id="failures">7. Speedups we rejected and why one tie-swap changes a plan</h2>
          <p>
            Speed only helps if the robot still solves PushT. Before testing, we fixed 96 distinct PushT starts across 3 solver seeds for 288 total trials. An episode succeeds when the position error of the agent and block drops below 20 and the angle error drops below pi/9 after any command. Recorded expert actions solve 96 of 96 episodes, and zero actions solve 0 of 96.
          </p>
          <p>
            The three seeds on one start state are not independent. We paired outcomes by episode and resampled all 96 start states with their three seeds kept together (10,000 bootstrap samples). Every kept change had to hold the 95% confidence interval lower bound above -7.5 percentage points against eager FP32 (198/288).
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
              <strong>How a 1e-7 rounding difference causes a 0.62 action error.</strong>{" "}
              In CPU testing, a four-root batch differed by 0.62064 from the matching single-root plan. On a fresh two-thread run, both versions agreed to 1.19e-7, and identical cost vectors reproduced every candidate across all 30 rounds.
            </p>
            <p>
              We swapped the costs of two near-tied plans across the 30th-vs-31st elite cutoff in round 6. Running the remaining 24 rounds normally reproduced the 0.62064 difference at the exact same action coordinate. Once one borderline plan enters the elite set, the Gaussian mean shifts and later rounds search a different region. We therefore require both numerical tolerances and closed-loop PushT checks.
            </p>
          </div>

          <p>
            We rejected most of the 91 steps in our optimization log. Some changes ran slower than cuBLAS. Others ran faster in timing tests but failed the task-success gate or drifted on a second L4.
          </p>

          <RejectedIdeasLog />

          <h2 id="hardware">8. Other GPUs and the FPGA study</h2>
          <p>
            Our custom CUDA kernels and 27 MiB L2 pin target the NVIDIA L4. The search tree and graph replay also speed up other GPUs. Single-scene checks (kept separate from our L4 headline numbers) showed gains on three other devices:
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

          <h3>Results of our FPGA predictor study</h3>
          <p>
            Our October proposal asked whether an FPGA predictor paired with a GPU image encoder could beat a GPU-only planner. We built the RTL predictor and verified it in Verilator. It passed 15 bit- and cycle-accurate tests, caught 18 of 18 injected arithmetic faults, and matched PyTorch within 3.50e-5. We then synthesized the design with Yosys for an AMD VU47P.
          </p>
          <p>
            Moving elementwise math into a separate time-multiplexed unit cut resources at 16 lanes from 16,204 LUTs and 53 DSPs to 3,990 LUTs and 24 DSPs. That 8-bit weight, 16-bit activation design had 1.088% relative L2 error on 12 held-out scenes. Packing two 9-bit activations per DSP cut DSPs to 16 (4,489 LUTs), but relative error rose to 3.992%.
          </p>
          <p>
            At an assumed 250 MHz clock, a 64-lane dual-MAC engine projects 394 ms for search before PCIe transfer or place-and-route. That figure is a synthesis projection; we did not time the design on hardware. At 93 ms in FP32 and 56 ms in BF16, the L4 GPU was faster on this workload.
          </p>

          <h2 id="reproduce">9. Choose a planner and verify the numbers</h2>
          <div className="wm-two-col">
            <div className="wm-card">
              <h3>Strict FP32</h3>
              <p style={{ fontSize: "14.5px", marginBottom: 0 }}>
                Use FP32 replay (115.3 ms, 7.61x) for portability, or the L4-tuned <code>I45</code> planner (93.1 ms, 9.7x) for minimum single-call latency. Both match the public tree on all 196/288 PushT successes. For multi-robot serving, use <code>T29</code> at batch 8 (13.55 calls/s at 5.2 J per call).
              </p>
            </div>
            <div className="wm-card">
              <h3>Mixed BF16</h3>
              <p style={{ fontSize: "14.5px", marginBottom: 0 }}>
                Use BF16 replay (56.3 ms, 15.58x, 200/288 PushT successes) when the process stays resident past 830 calls. Inspect specific starts if single episodes matter: BF16 gained 15 episodes and lost 11 against the FP32 tree.
              </p>
            </div>
          </div>

          <p>
            Every table and chart on this page comes from archived raw files in{" "}
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              github.com/Samarth2709/treecem
            </a>{" "}
            under the MIT license. Check the saved statistics on any CPU with NumPy, or run the December 16 benchmark on an NVIDIA GPU:
          </p>

          <pre>
            <code>{`git clone https://github.com/Samarth2709/treecem.git
cd treecem

# Verify all saved numbers on CPU
python scripts/verify_report.py
python scripts/verify_tuning_results.py

# Run the matched L4 comparison (CUDA 12.8 + PyTorch 2.8)
python experiments.py benchmark --device cuda --scenes 12 6 20 --seed 47 \\
  --warmups 3 --repeats 30 \\
  --configs baseline baseline_compiled optimized_tree_cuda \\
            optimized_tree_fp32_replay optimized_tree_bf16_safe_hoist_merge \\
  --output runs/comparison/benchmark.json`}</code>
          </pre>

          <footer className="wm-footer">
            <p>
              <strong>Team 25 (COMS E6998, Fall 2026, Columbia University):</strong>{" "}
              Sayem Kamal (search tree, profiling, final repo assembly), Samarth Kumbla (L4 baseline and benchmarking, FP32 kernel tuning, batched serving), Jivin Yalamanchili (BF16 planner, Intel Arc port, verification and tests), and Samay Lakhani (precision and round sweeps, other GPUs, initial dashboard).
            </p>
            <p>
              MIT License:{" "}
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                github.com/Samarth2709/treecem
              </a>
              . Return to <Link href="/">samarthkumbla.com</Link>.
            </p>
          </footer>
        </article>
      </div>
    </>
  );
}
