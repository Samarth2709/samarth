import Link from "next/link";
import {
  BenchmarkExplorer,
  KernelProfileInspector,
  RejectedIdeasLog,
  SearchTreeVisualizer,
  StartupBreakEvenCalculator,
} from "./components/InteractiveVisuals";
import {
  AttentionTileDiagram,
  ConditioningAndMergeDiagram,
  CudaGraphDiagram,
  FlatVsTreeDiagram,
  KvCacheDiagram,
  L2PinningDiagram,
  ReadingProgressBar,
  WorldModelLoopDiagram,
} from "./components/TeachingDiagrams";
import { OTHER_HARDWARE_ROWS, QUALITY_ROWS } from "./data";

const REPO_URL = "https://github.com/Samarth2709/treecem";
const DASHBOARD_URL =
  "https://github.com/Samarth2709/treecem/blob/main/results/dashboard/README.md";
const HISTORY_URL =
  "https://github.com/Samarth2709/treecem/blob/main/docs/optimization-history.md";
const REPORT_PDF = "/worldmodel/attachments/Team25_HPML_Final_Report.pdf";
const SLIDES_PDF = "/worldmodel/attachments/Team25-presentation.pdf";
const DATA_ZIP = "/worldmodel/attachments/measurements.zip";

function SectionDivider() {
  return (
    <div className="wm-divider" aria-hidden="true">
      <span>·</span>
      <span>·</span>
      <span>·</span>
    </div>
  );
}

export default function WorldModelArticlePage() {
  return (
    <>
      <ReadingProgressBar />

      <header className="wm-topbar">
        <div className="wm-topbar-inner">
          <Link href="/" className="wm-brand">
            <span>samarthkumbla.com</span>
            <span className="wm-brand-sep">/</span>
            <span className="wm-brand-tag">worldmodel</span>
          </Link>
          <nav className="wm-nav-links" aria-label="Article resources">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              Code
            </a>
            <a href={SLIDES_PDF} target="_blank" rel="noopener noreferrer">
              Slides
            </a>
            <a href={REPORT_PDF} target="_blank" rel="noopener noreferrer">
              Report PDF
            </a>
            <a href="#attachments">Attachments</a>
          </nav>
        </div>
      </header>

      <main className="wm-main">
        <article className="wm-article">
          <p className="wm-kicker">
            Columbia University · COMS E6998 High Performance Machine Learning
          </p>
          <h1 className="wm-title">
            How we cut world-model planning from 901 ms to 56 ms on one NVIDIA L4
          </h1>
          <p className="wm-subtitle">
            We profiled LeWorldModel on PushT, replaced 300 flat rollouts with a shared-prefix search tree, wrote custom narrow CUDA kernels, and cut out the speedups that broke control.
          </p>

          <div className="wm-byline">
            <div className="wm-avatar" aria-hidden="true">
              T25
            </div>
            <div>
              <div className="wm-byline-names">
                Samarth Kumbla, Sayem Kamal, Jivin Yalamanchili, and Samay Lakhani
              </div>
              <div className="wm-byline-meta">
                December 18, 2026 · 7 min read · MIT License
              </div>
            </div>
          </div>

          <div className="wm-resource-strip">
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              GitHub repository
            </a>
            <a href={REPORT_PDF} target="_blank" rel="noopener noreferrer">
              IEEE report (PDF)
            </a>
            <a href={SLIDES_PDF} target="_blank" rel="noopener noreferrer">
              Presentation slides (PDF)
            </a>
            <a href={DATA_ZIP} download>
              Raw measurements (ZIP)
            </a>
            <a href={HISTORY_URL} target="_blank" rel="noopener noreferrer">
              91-step log
            </a>
          </div>

          <p>
            For our High Performance Machine Learning project, we set out to make a learned world model fast enough for real-time robot control without retraining it. We used{" "}
            <a
              href="https://github.com/lucas-maes/le-wm"
              target="_blank"
              rel="noopener noreferrer"
            >
              LeWorldModel
            </a>{" "}
            on PushT, where a circular robot pushes a T-shaped block onto a green target from camera images alone.
          </p>
          <p>
            The model looks small on paper: a Vision Transformer encoder and a 6-layer dynamics predictor with a 3-frame context window. Still, one compiled FP32 planning call took <strong>901 ms</strong> on an NVIDIA L4, far too slow for responsive control. By profiling one bottleneck at a time, we cut a single call to <strong>93 ms</strong> in FP32 (9.7x faster) and <strong>56 ms</strong> in mixed BF16 (15.6x faster) while solving the same share of PushT tasks.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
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
              PushT replay using recorded L4 timings: compiled baseline at 901 ms per call (left) vs. TreeCEM at 93 ms (right). TreeCEM finishes in 0.47 s while the baseline is still planning move 2.
            </figcaption>
          </figure>

          <div className="wm-headline-nums">
            <div>
              <div className="wm-headline-val accent">901 → 93 ms</div>
              <div className="wm-headline-label">
                9.7x faster single call in FP32 on one L4
              </div>
            </div>
            <div>
              <div className="wm-headline-val teal">878 → 56 ms</div>
              <div className="wm-headline-label">
                15.6x faster single call in mixed BF16
              </div>
            </div>
            <div>
              <div className="wm-headline-val">13.55 calls/s</div>
              <div className="wm-headline-label">
                12.1x batch-8 throughput; energy drops from 62.9 J to 5.2 J
              </div>
            </div>
            <div>
              <div className="wm-headline-val">196 vs. 198</div>
              <div className="wm-headline-label">
                PushT successes out of 288 trials (200/288 in BF16)
              </div>
            </div>
          </div>

          <h2>How LeWorldModel plans</h2>
          <p>
            Each planning call takes two 224x224 RGB images, the current frame and the goal frame, and encodes both into 192-dimensional latent vectors. From there, the planner searches in latent space with the Cross-Entropy Method (CEM). Every round samples 300 five-step action plans, rolls them forward through the 6-layer predictor, scores each final latent against the goal with L2 distance, keeps the top 30 elites, and refits its Gaussian distribution. Running 30 rounds means 45,000 predicted states for one move.
          </p>

          <WorldModelLoopDiagram />

          <SectionDivider />

          <h2>1. First, we profiled the baseline</h2>
          <p>
            Nsight Systems showed the GPU was busy 99.6% of the time during search, which made the card look saturated at first glance. Looking inside the trace told another story. Image encoding took only 14.1 ms (1.6%). Inside search, a single PyTorch FlashAttention kernel spent <strong>507.6 ms</strong>, or 60% of all GPU time, across 924 launches.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/profile.svg"
                alt="Nsight Systems GPU time breakdown comparing Compiled baseline (846.4 ms), Search tree (132.7 ms), and Final single call (83.3 ms)"
              />
            </div>
            <figcaption className="wm-figcaption">
              GPU time breakdown across three stages. Attention drops from 507.6 ms to 2.6 ms, leaving matrix multiplies at 87% of remaining GPU time.
            </figcaption>
          </figure>

          <p>
            Re-profiling after each fix became our main loop. Every time we removed one bottleneck, a new one rose to the top: oversized attention, CPU launch overhead, repeated rollout prefixes, and tiny matrix kernels.
          </p>

          <div className="wm-wide">
            <KernelProfileInspector />
          </div>

          <SectionDivider />

          <h2>2. Fixing attention and launch overhead (901 → 354 ms)</h2>
          <p>
            Before touching the search algorithm, we recovered 2.54x without changing the chosen plans.
          </p>

          <span className="wm-step-kicker">Direct short attention</span>
          <h3>Replacing a 64x64 tile with direct 3-token math</h3>
          <p>
            Because the predictor attends over at most 3 tokens, our attention score matrix is at most 3x3. PyTorch dispatched a long-sequence kernel built around 64x64 tiles, spending 0.55 ms per launch on 99.8% padded zeros. Computing the exact 1-to-3 key attention directly collapsed attention from 508 ms to about 3 ms.
          </p>

          <AttentionTileDiagram />

          <pre>
            <code>{`# Direct short attention for context length T <= 3
scores = (q * k_ctx).sum(dim=-1) * scale           # [B, H, T]
weights = torch.softmax(scores, dim=-1)             # [B, H, T]
out = (weights.unsqueeze(-1) * v_ctx).sum(dim=-2)  # [B, H, D]`}</code>
          </pre>

          <span className="wm-step-kicker">KV caching</span>
          <h3>Reusing keys and values across rollout steps</h3>
          <p>
            The baseline had no KV cache and recomputed earlier tokens at every rollout step. Just like an LLM decode loop, we cached K and V across the growing 3-token prefix so each latent is projected once. At steps 4 and 5, the 3-frame window slides forward and shifts token positional embeddings, so we handle those two shifted steps separately.
          </p>

          <KvCacheDiagram />

          <span className="wm-step-kicker">Whole-loop CUDA Graph</span>
          <h3>Why attention + KV cache gave only 1.1x until we graphed all 30 rounds</h3>
          <p>
            Timing short attention and KV caching on their own gave only a <strong>1.1x</strong> speedup. Once the slow attention kernel vanished, the GPU ran thousands of tiny microsecond kernels faster than Python and the CPU could queue them between rounds.
          </p>

          <CudaGraphDiagram />

          <p>
            We preallocated static GPU buffers for the CEM state, kept random sampling on GPU, and captured all 30 rounds into <strong>one CUDA Graph</strong>. Replaying the search in one host launch cut latency from <strong>901 ms to 354 ms (2.54x)</strong> with identical trajectories.
          </p>

          <SectionDivider />

          <h2>3. Turning flat rollouts into a search tree (354 → 155 ms)</h2>
          <p>
            Flat CEM rolls out 300 independent 5-step plans per round (1,500 predictor evaluations). Early actions often overlap, yet we ran the full 6-layer transformer 300 separate times at steps 0 and 1.
          </p>
          <p>
            We grouped the 300 plans into a shared-prefix tree (TreeCEM): 30 groups share depths 0 and 1 (30 unique nodes each), split into 2 branches for depths 2 and 3 (60 nodes each), and fan out into 5 final moves at depth 4 (300 leaves). That totals <strong>480 nodes per round instead of 1,500</strong>, cutting predictor work by 68% while still scoring 300 full plans. Latency fell from <strong>354 ms to 155 ms</strong> (5.8x over baseline).
          </p>

          <FlatVsTreeDiagram />

          <div className="wm-wide">
            <SearchTreeVisualizer />
          </div>

          <SectionDivider />

          <h2>4. Graph merges and custom L4 kernels (155 → 93 ms in FP32)</h2>
          <p>
            At 155 ms, Nsight Compute showed our tree round averaged only <strong>3.6 TFLOP/s</strong> and 25% SM busy on a 30.3 TFLOP/s card.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/roofline.svg"
                alt="NVIDIA L4 FP32 roofline plot showing matrix multiplies, elementwise, and norm kernels well below peak compute and memory limits"
              />
            </div>
            <figcaption className="wm-figcaption">
              L4 roofline after the search tree. Most kernels sit well below both roofs because 30-row and 60-row matrices are too small to fill the GPU.
            </figcaption>
          </figure>

          <blockquote className="wm-quote">
            <p>
              After the tree, we were launching over 16,000 tiny kernels per call averaging 8 us each, and every narrow matrix multiply paid a fixed launch floor.
            </p>
          </blockquote>

          <span className="wm-step-kicker">Graph merges &amp; encoder</span>
          <h3>Batching conditioning, graphing the encoder, and merging depth 4</h3>
          <p>
            Each transformer block uses adaptive LayerNorm driven by the robot action. Instead of projecting repeated action rows inside every depth and layer, we projected all 480 unique actions once at the start of the round for all 6 layers (153 to 136 ms). Next, once search shrank, the eager ViT encoder grew to 6% of total time; stacking the current and goal frames into a batch of 2 inside a CUDA Graph cut another 6% (136 to 128 ms).
          </p>
          <p>
            At depth 4, the shifted 3-frame window needs 2 parent slots (120 unique rows from 60 parents) plus 1 leaf slot (300 rows). Running them separately doubled kernel launches. Merging both into one 420-row residual and matrix-multiply path eliminated 22 LayerNorm and residual kernels per round (128 to 118 ms).
          </p>

          <ConditioningAndMergeDiagram />

          <span className="wm-step-kicker">Zero-copy attention &amp; depth-0 skip</span>
          <h3>Reading split KV caches in Triton and skipping 1-token attention</h3>
          <p>
            Concatenating parent and child KV buffers before attention still triggered dozens of small copy kernels per round. We wrote a short Triton attention kernel that reads the split K and V buffers directly in place. We also noticed that depth 0 has only 1 key in its context. With one key, <code>softmax([score])</code> is always <code>1.0</code>, so we skip the Q projection, dot product, and softmax completely:
          </p>

          <pre>
            <code>{`# At depth 0 (1 key): softmax([score]) == 1.0, so attention(q, k, v) == v
v = linear_v(x_norm)
attn_out = out_proj(v)`}</code>
          </pre>

          <span className="wm-step-kicker">Narrow FP32 GEMMs &amp; L2 weight pinning</span>
          <h3>Beating cuBLAS on small matrices and stopping L2 eviction</h3>
          <p>
            Standard cuBLASLt kernels paid a roughly 7 us floor on our 30-, 60-, and 180-row matrices. We searched the full cuBLASLt algorithm space, folded split-K reductions into following ops, and wrote custom narrow FP32 CUDA kernels up to 192 rows with fused exact GELU (cuBLASLt&apos;s built-in approximate GELU drifted past our accuracy limit). Adding <code>cp.async</code> pipelining to overlap weight loads with compute dropped latency from <strong>118 ms to 98 ms</strong>.
          </p>
          <p>
            One stall remained at the start of every round. Depth 4&apos;s 420-row activations swept the L4&apos;s 48 MiB L2 cache clean, forcing depth 0 to reload weights from DRAM (~116 us lost per round). Pinning 27 MiB of depth-0 weights with CUDA persisting L2 windows cut another 5%, reaching <strong>93.1 ms</strong> in FP32 (9.7x).
          </p>

          <L2PinningDiagram />

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/latency.svg"
                alt="Full single-call FP32 latency ladder from 901.1 ms baseline down to 93.1 ms final planner"
              />
            </div>
            <figcaption className="wm-figcaption">
              FP32 latency ladder on one L4: 901 ms baseline to 354 ms (KV cache + graph), 155 ms (TreeCEM), and 93 ms (final kernels + L2 pin).
            </figcaption>
          </figure>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/steps.svg"
                alt="Fine-grained ablation waterfall from 153.2 ms search tree down to 93.1 ms final planner"
              />
            </div>
            <figcaption className="wm-figcaption">
              Step-by-step drop from the 153 ms search tree down to 93 ms.
            </figcaption>
          </figure>

          <SectionDivider />

          <h2>5. Selective mixed BF16 (56 ms) and cold-start break-even</h2>
          <p>
            To unlock Tensor Cores in our portable planner, we tested TF32, FP16, and mixed BF16. TF32 dropped PushT wins to 190/288, and FP16 dropped to 192/288 because its narrow exponent struggled with activation spikes. Mixed BF16 kept FP32&apos;s exponent range. By running only the transformer matrix multiplies in BF16 and leaving the action encoder, prediction head, cost, and CEM updates in FP32, latency dropped from <strong>878 ms to 56.3 ms (15.6x)</strong> while solving <strong>200/288</strong> episodes.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/matched_l4.png"
                alt="L4 benchmark comparing eager FP32, compiled FP32, public search tree, FP32 replay, and mixed BF16 replay"
              />
            </div>
            <figcaption className="wm-figcaption">
              Portable planner comparison on one L4. Mixed BF16 replay reaches 56.3 ms (15.6x over compiled FP32).
            </figcaption>
          </figure>

          <div className="wm-wide">
            <BenchmarkExplorer />
          </div>

          <p>
            Warm latency hides one real cost: cold compilation and CUDA Graph capture took 213 s for BF16 replay compared to 1.35 s for eager mode. In a long-running robot controller that pays setup once at boot, graph replay wins by an order of magnitude (passing the public tree after ~830 cold calls). For a quick 40-call script, eager mode finishes sooner.
          </p>

          <div className="wm-wide">
            <StartupBreakEvenCalculator />
          </div>

          <SectionDivider />

          <h2>6. Serving 8 robots at once at 72 W</h2>
          <p>
            Because narrow tree depths still leave part of the L4 idle, we also built a batched planner where 8 independent robots share one GPU. At batch size 8, throughput rose from 1.11 to <strong>13.55 calls/s (12.1x)</strong> and peak GPU memory fell from 531 MiB to 505 MiB. Since board power stayed near its 72 W cap in both cases (70 W vs. 71 W), energy per call fell from <strong>62.9 J to 5.2 J</strong>.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/sweep.svg"
                alt="Batch-8 throughput comparison: 1.1 calls/s baseline, 11.3 calls/s search tree, and 13.5 calls/s final batched planner"
              />
            </div>
            <figcaption className="wm-figcaption">
              Batch-8 FP32 throughput on one L4 reaches 13.55 calls/s (12.1x over baseline).
            </figcaption>
          </figure>

          <p>
            Two single-call tricks reversed at larger batch sizes. First, running all 8 requests together at depth 4 spilled out of the 48 MiB L2 cache into DRAM; splitting only depth 4 into pairs while keeping depths 0 to 3 batched fixed the spill. Second, pinning 27 MiB of L2 for depth-0 weights starved batched activations and slowed batch 16 by 4%, so our serving planner enables L2 pinning only at batch size 1.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/system.svg"
                alt="System metrics for batch-8 serving comparing power, utilization, peak memory, and energy per call"
              />
            </div>
            <figcaption className="wm-figcaption">
              Batch-8 telemetry: power stays near 71 W while energy per planning call drops 12.1x.
            </figcaption>
          </figure>

          <SectionDivider />

          <h2>7. What broke and what we threw away</h2>
          <p>
            Across 288 PushT trials, FP32 TreeCEM (196/288) and mixed BF16 (200/288) matched the 198/288 baseline, while TF32, FP16, a narrower tree, and 20-round BF16 dropped too far and were cut.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/tradeoff.svg"
                alt="Latency versus PushT task success across 288 trials showing passing FP32 and BF16 planners versus rejected configs"
              />
            </div>
            <figcaption className="wm-figcaption">
              Latency vs. PushT wins out of 288 trials. TF32, FP16, 20-round BF16, and narrower trees all fell short.
            </figcaption>
          </figure>

          <div className="wm-table-wrap wm-wide">
            <table className="wm-table">
              <thead>
                <tr>
                  <th>Policy (288 PushT trials)</th>
                  <th>Precision</th>
                  <th className="num">Rounds</th>
                  <th className="num">Solved</th>
                  <th className="num">Diff (pp)</th>
                  <th>Status</th>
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
                    <td>
                      <span className={`wm-badge ${row.pass ? "pass" : "fail"}`}>
                        {row.pass ? "Kept" : "Cut"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="wm-aside warn">
            <p className="wm-aside-title">
              Debugging note: how a 1e-7 rounding shift caused a 0.62 action jump
            </p>
            <p>
              Early in testing, a batched plan diverged by <strong>0.62</strong> from the single-root plan. It looked like a memory bug, but both paths agreed to <code>1.2e-7</code> until round 6, where two nearly tied candidates straddled the 30th-vs-31st elite cutoff. Swapping those two costs reproduced the exact <code>0.62</code> jump: in iterative CEM, one borderline flip shifts the Gaussian mean and sends the remaining 24 rounds down a different branch.
            </p>
          </div>

          <p>
            Most of our 91 experiments went into the reject pile. A fused Triton MLP hit 0.68x of cuBLAS, fusing depths 0 to 2 into one persistent kernel hit 0.88x because grid barriers cost nearly as much as launches, and a second CUDA stream slowed depth 0 because the L4 was already at its 72 W power limit.
          </p>

          <div className="wm-wide">
            <RejectedIdeasLog />
          </div>

          <SectionDivider />

          <h2>8. Other hardware and takeaways</h2>
          <p>
            Our custom CUDA kernels target the L4, but the search tree and whole-call replay generalize cleanly. Without device-specific tuning, we saw 3.2x to 6.2x speedups on three other GPUs:
          </p>

          <div className="wm-table-wrap wm-wide">
            <table className="wm-table">
              <thead>
                <tr>
                  <th>Device</th>
                  <th>Precision</th>
                  <th className="num">Before</th>
                  <th className="num">After</th>
                  <th className="num">Speedup</th>
                </tr>
              </thead>
              <tbody>
                {OTHER_HARDWARE_ROWS.map((row) => (
                  <tr key={row.device}>
                    <td>{row.device}</td>
                    <td className="mono">{row.precision}</td>
                    <td className="num">{row.beforeMs}</td>
                    <td className="num">{row.afterMs}</td>
                    <td className="num">
                      <span className="wm-badge blue">{row.speedup}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p>
            We also built and synthesized an FPGA dynamics predictor to test whether offloading search could beat the GPU. Even before PCIe transfer overhead, a 64-lane quantized engine at 250 MHz projected 394 ms per search, well behind our 93 ms FP32 and 56 ms BF16 GPU planners.
          </p>

          <h3>Four habits we are taking forward</h3>
          <ol>
            <li>
              Re-profile after every win. Fixing attention exposed CPU launch overhead, fixing launches exposed repeated prefixes, and fixing prefixes exposed narrow tiles and L2 eviction.
            </li>
            <li>
              Ignore top-level GPU utilization. Our baseline reported 99.6% busy while filling 99.8% of every attention tile with zeros.
            </li>
            <li>
              Cut redundant math before writing custom CUDA. KV caching, whole-loop graphing, and prefix sharing gave us 5.8x before a single custom kernel.
            </li>
            <li>
              Check downstream task accuracy early. Testing full PushT episodes saved us from shipping TF32, FP16, narrower trees, and 20-round BF16.
            </li>
          </ol>

          <SectionDivider />

          <h2 id="attachments">Attachments &amp; code</h2>
          <p>
            Download the report, slides, or raw data below, or browse the code on GitHub.
          </p>

          <div className="wm-attachments">
            <a
              href={REPORT_PDF}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-attachment-card"
            >
              <div className="wm-attachment-left">
                <span className="wm-attachment-ext">PDF</span>
                <div>
                  <div className="wm-attachment-title">
                    Team 25 Final IEEE Report (106 KB)
                  </div>
                  <div className="wm-attachment-sub">
                    Full derivations, Nsight tables, statistical intervals, and FPGA synthesis results.
                  </div>
                </div>
              </div>
              <span className="wm-attachment-action">Open →</span>
            </a>

            <a
              href={SLIDES_PDF}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-attachment-card"
            >
              <div className="wm-attachment-left">
                <span className="wm-attachment-ext">PDF</span>
                <div>
                  <div className="wm-attachment-title">
                    Final Presentation Slides (111 KB)
                  </div>
                  <div className="wm-attachment-sub">
                    25-slide walk-through of the four bottlenecks and PushT demo.
                  </div>
                </div>
              </div>
              <span className="wm-attachment-action">Open →</span>
            </a>

            <a href={DATA_ZIP} download className="wm-attachment-card">
              <div className="wm-attachment-left">
                <span className="wm-attachment-ext">ZIP</span>
                <div>
                  <div className="wm-attachment-title">
                    Archived Measurements (37 KB)
                  </div>
                  <div className="wm-attachment-sub">
                    Raw CSV and JSON timing logs plus 288-episode PushT results.
                  </div>
                </div>
              </div>
              <span className="wm-attachment-action">Download ↓</span>
            </a>

            <a
              href={HISTORY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-attachment-card"
            >
              <div className="wm-attachment-left">
                <span className="wm-attachment-ext">LOG</span>
                <div>
                  <div className="wm-attachment-title">
                    All 91 Optimization Steps
                  </div>
                  <div className="wm-attachment-sub">
                    Every kept and rejected latency and batching experiment on GitHub.
                  </div>
                </div>
              </div>
              <span className="wm-attachment-action">View →</span>
            </a>

            <a
              href={DASHBOARD_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="wm-attachment-card"
            >
              <div className="wm-attachment-left">
                <span className="wm-attachment-ext">REPO</span>
                <div>
                  <div className="wm-attachment-title">
                    TreeCEM Codebase &amp; Dashboard
                  </div>
                  <div className="wm-attachment-sub">
                    github.com/Samarth2709/treecem · MIT License
                  </div>
                </div>
              </div>
              <span className="wm-attachment-action">GitHub →</span>
            </a>
          </div>

          <div className="wm-tags" aria-label="Topics">
            <span className="wm-tag">World Models</span>
            <span className="wm-tag">CUDA</span>
            <span className="wm-tag">GPU Optimization</span>
            <span className="wm-tag">PyTorch</span>
            <span className="wm-tag">Robotics</span>
            <span className="wm-tag">COMS E6998</span>
          </div>

          <footer className="wm-footer">
            <p>
              Team 25 (Columbia University): Samarth Kumbla, Sayem Kamal, Jivin Yalamanchili, and Samay Lakhani. Code released under the MIT License at{" "}
              <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
                github.com/Samarth2709/treecem
              </a>
              . Back to <Link href="/">samarthkumbla.com</Link>.
            </p>
          </footer>
        </article>
      </main>
    </>
  );
}
