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
            We profiled LeWorldModel on PushT, replaced 300 flat rollouts with a shared-prefix search tree, wrote narrow FP32 CUDA kernels, and learned which speedups broke robot control.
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
                December 18, 2026 · 14 min read · MIT License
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
              91-step experiment log
            </a>
          </div>

          <p>
            When we started our final project for High Performance Machine Learning, we wanted to make a learned world model fast enough for real-time robot control without retraining it. We picked{" "}
            <a
              href="https://github.com/lucas-maes/le-wm"
              target="_blank"
              rel="noopener noreferrer"
            >
              LeWorldModel
            </a>{" "}
            (LeWM) on the PushT benchmark, where a blue circular robot has to push a gray T-shaped block onto a green target using only camera images.
          </p>
          <p>
            On paper, the model looks tiny. The pretrained checkpoint (<code>quentinll/lewm-pusht</code>) is only 72 MB, and its dynamics predictor is a 6-layer transformer with a 3-frame context window. Even so, one planning call took <strong>901 ms</strong> on an NVIDIA L4 with <code>torch.compile</code> in FP32. Waiting nearly a full second before every move is way too slow for a robot.
          </p>
          <p>
            Over 91 logged experiments, we cut that single planning call to <strong>93.1 ms</strong> in strict FP32 (9.7x faster) and <strong>56.3 ms</strong> in selective mixed BF16 (15.6x faster on our matched L4 run), while keeping the pretrained weights untouched and solving the same fraction of PushT episodes. Here is the exact order in which we profiled the system, spotted each bottleneck, and built the fixes so you can follow along and reuse the same ideas on your own GPU workloads.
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
              Side-by-side PushT replay using our recorded FP32 timings on one NVIDIA L4: compiled baseline at 901 ms per call (left) vs. TreeCEM I45 at 93 ms (right). TreeCEM places the T-block on the green target in 0.47 s while the baseline is still planning move 2 of 5.
            </figcaption>
          </figure>

          <div className="wm-headline-nums">
            <div>
              <div className="wm-headline-val accent">901 → 93 ms</div>
              <div className="wm-headline-label">
                9.7x faster single call in strict FP32 on one L4 (I45)
              </div>
            </div>
            <div>
              <div className="wm-headline-val teal">878 → 56 ms</div>
              <div className="wm-headline-label">
                15.6x faster in mixed BF16 on the matched Dec 16 run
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

          <h2>How LeWorldModel plans (and our ground rules)</h2>
          <p>
            Before touching any code, we mapped out what one planning call computes. The robot receives two 224x224 RGB images: its current camera frame and the goal frame. A small Vision Transformer encodes each image into a 192-dimensional latent vector. From there, the planner never looks at pixels again. It searches inside latent space using the Cross-Entropy Method (CEM).
          </p>
          <p>
            In each CEM round, the solver samples 300 candidate action plans, where one plan is 5 latent steps (5 two-dimensional robot commands per step). The 6-layer transformer predicts the future latent state step by step for all 300 plans, scores each final state against the goal vector with L2 distance, keeps the top 30 elites, and refits its Gaussian sampling distribution. It repeats this loop for 30 rounds. That adds up to 45,000 predicted states per planning call.
          </p>

          <WorldModelLoopDiagram />

          <p>
            We locked down three rules early so our speedups would stay honest:
          </p>
          <ul>
            <li>
              Keep the pretrained <code>quentinll/lewm-pusht</code> weights completely unchanged and keep the full search budget of 30 rounds and 300 candidate plans.
            </li>
            <li>
              Time the entire planning call from preprocessed CPU tensors to the returned plan on CPU, including host-to-device transfer, both image encodings, all 30 CEM rounds, output transfer, and CUDA synchronization.
            </li>
            <li>
              Check every speedup on 288 PushT episodes (96 fixed start states times 3 solver seeds) against a pre-registered quality floor: the 95% cluster-bootstrap confidence interval had to stay above -7.5 percentage points relative to the eager FP32 baseline (198/288).
            </li>
          </ul>

          <SectionDivider />

          <h2>1. First, we profiled the baseline with Nsight Systems</h2>
          <p>
            Our first check was Nsight Systems on two compiled FP32 planning calls on an NVIDIA L4 (24 GB, PyTorch 2.8, CUDA 12.8). One number immediately caught us off guard: during search, the GPU was busy 99.6% of the time. If we had stopped at <code>nvidia-smi</code> utilization, we would have assumed the card was saturated and moved on.
          </p>
          <p>
            Looking inside the trace told a different story. Image encoding took only 14.1 ms out of 861.0 ms (1.6%). Even if we made the vision encoder instant, the planning call would still take 846 ms. Inside search, a single attention kernel (<code>fmha_cutlassF_f32_aligned_64x64_rf_sm80</code>) burned <strong>507.6 ms</strong>, or 60% of all GPU time, across 924 launches. Matrix multiplies took most of the rest.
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
              Nsight Systems GPU time breakdown across three stages of our project. Attention drops from 507.6 ms in the baseline to 2.6 ms in our final strict-FP32 planner, leaving matrix multiplies at 87% of remaining GPU time.
            </figcaption>
          </figure>

          <p>
            Profiling after each change became our main loop for the entire project. Every time we crushed one bottleneck, a new one rose to the top. Across the whole optimization path, we hit four distinct bottlenecks in order: oversized attention kernels, CPU kernel launch overhead, repeated rollout predictions, and small matrix kernels that underused the GPU.
          </p>

          <div className="wm-wide">
            <KernelProfileInspector />
          </div>

          <SectionDivider />

          <h2>2. Fixing attention and launch overhead without changing a single plan</h2>
          <p>
            Before we touched the search algorithm itself, we wanted to know how much speed we could recover while producing the exact same trajectories as the baseline. Three fixes got us from 901.1 ms down to 354.1 ms (2.54x), with bit-matched PushT control on all 288 episodes.
          </p>

          <span className="wm-step-kicker">Optimization 1 · Direct short attention</span>
          <h3>Replacing a 64x64 library tile with direct 3-token attention</h3>
          <p>
            In LeWorldModel, each rollout step is one token, and the predictor looks back at 3 tokens at most. That means our attention score matrix is at most 3x3. PyTorch&apos;s scaled dot-product attention dispatched a general-purpose CUTLASS FlashAttention kernel designed for long sequences with 64x64 tiles. Whether we fed it 1, 2, or 3 tokens, that kernel took the same 0.55 ms per launch, and the planner launched it 924 times per call (30 rounds x 5 steps x 6 layers, plus the encoder).
          </p>

          <AttentionTileDiagram />

          <p>
            Because the sequence length never exceeds 3, we bypassed the tiled kernel and computed the exact attention formula directly for 1 to 3 keys:
          </p>

          <pre>
            <code>{`# Direct short attention for context length T <= 3 (exact same math)
# q: [B, H, 1, D],  k_ctx / v_ctx: [B, H, T, D]
scores = (q * k_ctx).sum(dim=-1) * scale       # [B, H, T], T in {1, 2, 3}
weights = torch.softmax(scores, dim=-1)         # [B, H, T]
out = (weights.unsqueeze(-1) * v_ctx).sum(dim=-2)  # [B, H, D]`}</code>
          </pre>

          <p>
            Removing the 64x64 padding immediately collapsed attention from 508 ms down to roughly 3 ms per call while choosing the exact same plans.
          </p>

          <span className="wm-step-kicker">Optimization 2 · KV caching</span>
          <h3>Caching keys and values across rollout steps</h3>
          <p>
            The original planner had no KV cache. At step 1 it computed K and V for token 1; at step 2 it recomputed token 1 from scratch alongside token 2; at step 3 it recomputed tokens 1 and 2 again. Just like an LLM decode loop, we stored each step&apos;s K and V tensors for the growing prefix (depths 0, 1, and 2) so every latent state was projected once and reused at the next step.
          </p>

          <KvCacheDiagram />

          <p>
            There is one subtlety here that tripped us up until we checked the model&apos;s positional encodings. Because the predictor has a 3-frame sliding window, depths 3 and 4 shift the window forward by one slot. Once the window shifts, an older token moves to a new slot index and gets a different positional embedding, so we cannot blindly reuse its old cached K and V without accounting for the shift. We handled that cleanly at depths 3 and 4, which paid off even more once we added the search tree.
          </p>

          <span className="wm-step-kicker">Optimization 3 · Whole-loop CUDA Graph</span>
          <h3>Why short attention + KV cache gave only 1.1x until we graphed all 30 rounds</h3>
          <p>
            When we timed short attention and the KV cache together on their own, we got a surprise: end-to-end latency improved by only <strong>1.1x</strong>. We had eliminated hundreds of milliseconds of GPU math, yet the wall clock barely moved.
          </p>
          <p>
            Nsight Systems showed why. Once the slow attention kernel disappeared, the remaining GPU work consisted of thousands of tiny microsecond-scale kernels. Even though the compiled baseline already used CUDA Graphs inside individual rounds, Python and the CPU still had to step in between rounds and launch operations. The GPU finished each tiny kernel faster than the CPU could queue the next one.
          </p>

          <CudaGraphDiagram />

          <p>
            To remove the CPU from the inner loop, we allocated static GPU buffers for the entire CEM state (actions, latents, KV caches, elite indices, mean, and standard deviation), kept the random sampling on GPU, and captured all 30 CEM rounds into <strong>one CUDA Graph</strong>. Replaying that graph takes a single host launch. On our December 11 L4 benchmark (scenes 12 and 20 pooled), median latency dropped from <strong>901.1 ms to 354.1 ms (2.54x)</strong>. Because the search math never changed, PushT accuracy matched the eager baseline on every single episode: 198 solved, 0 gained, 0 lost.
          </p>

          <SectionDivider />

          <h2>3. Turning 300 flat rollouts into a shared-prefix search tree</h2>

          <span className="wm-step-kicker">Optimization 4 · TreeCEM (354.1 → 154.8 ms)</span>
          <h3>Cutting predictor work by 68% while still scoring 300 full plans</h3>
          <p>
            With attention fixed and launch overhead gone, our next profile pointed straight at the search algorithm. Flat CEM evaluates 300 completely independent 5-step plans every round, which means 1,500 predictor evaluations per round. Early in a plan, many sampled actions are close to one another, yet we ran the full 6-layer transformer 300 separate times at step 0 and 300 separate times at step 1.
          </p>
          <p>
            We restructured the 300 trajectories into a shared-prefix search tree (TreeCEM). We divide the 300 plans into 30 groups of 10. Each group shares its first two moves (depths 0 and 1, so only 30 unique nodes each). At depth 2, each branch splits into 2 sub-branches (60 unique nodes) that continue through depth 3 (60 nodes). At depth 4, each of those 60 branches fans out into 5 final moves to produce 300 distinct leaf trajectories.
          </p>

          <FlatVsTreeDiagram />

          <p>
            Adding the node counts across all five depths gives <code>30 + 30 + 60 + 60 + 300 = 480</code> unique nodes per round instead of <code>1,500</code>, a <strong>68% reduction</strong> in predictor evaluations while still scoring 300 full plans and picking the top 30 elites at the leaves. On the December 11 L4 run, median latency fell from <strong>354.1 ms to 154.8 ms</strong> (5.82x over the compiled baseline).
          </p>
          <p>
            Use the depth explorer below to inspect how the node count, 3-frame context window, and downstream kernel optimizations map onto each depth of the tree.
          </p>

          <div className="wm-wide">
            <SearchTreeVisualizer />
          </div>

          <SectionDivider />

          <h2>4. From 155 ms to 93 ms in strict FP32: graph merges and L4 kernels</h2>
          <p>
            At 154.8 ms, we ran Nsight Compute on one full tree round (548 kernels) to see why the L4 still was not near its peak. The L4 delivers 30.3 TFLOP/s in FP32 and 300 GB/s of DRAM bandwidth. Our tree round averaged only <strong>3.60 TFLOP/s</strong>, <strong>137 GB/s</strong>, 25% SM busy, and 27% occupancy. A separate 10 us periodic trace across 60 rounds showed a median DRAM throughput of just 46.1 GB/s (15.4% of peak).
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
              NVIDIA L4 FP32 roofline after introducing the search tree. Most kernels sit well below both the memory bandwidth roof (300 GB/s) and compute roof (30.3 TFLOP/s) because 30-row and 60-row matrices are too small to fill the GPU.
            </figcaption>
          </figure>

          <blockquote className="wm-quote">
            <p>
              High GPU utilization does not mean high efficiency. After the tree, we were launching 16,000 tiny kernels per call averaging 8 us each, and every small matrix multiply paid a fixed launch and scheduling floor.
            </p>
          </blockquote>

          <p>
            From the 153 ms tree baseline, we ran 60 systematic single-call experiments (<code>I01</code> through <code>I60</code>) in strict FP32 with TF32 turned off. Every kept step had to stay within a <code>1e-5</code> max action difference against an independent reference check. Six specific engineering changes carried us all the way down to 93.1 ms.
          </p>

          <span className="wm-step-kicker">Optimization 5 · Steps I01 &amp; I21 (153.2 → 135.7 ms)</span>
          <h3>Batching action conditioning once per round</h3>
          <p>
            Each transformer layer in LeWorldModel uses adaptive LayerNorm (AdaLN) conditioned on the robot&apos;s action. Originally, the planner projected actions repeatedly inside each depth and layer, costing about 9% of a round across 720 repeated rows. Because a TreeCEM round has only 480 distinct action vectors, step <code>I01</code> projects all 480 unique actions in one batched matrix multiply at the start of the round to produce conditioning vectors for all 6 layers at once. Step <code>I21</code> replaced scattered <code>stack</code> calls with one flat <code>index_select</code>. That single pass gave a 1.13x speedup with identical plans.
          </p>

          <span className="wm-step-kicker">Optimization 6 · Step I02 (135.7 → 127.6 ms)</span>
          <h3>Batching and CUDA-graphing the image encoder</h3>
          <p>
            When the search took 846 ms, spending 14 ms in the image encoder was noise. Once search shrank below 140 ms, eager image encoding jumped to 6.3% of total call time. Step <code>I02</code> stacked the current and goal frames into a batch of 2, compiled the ViT encoder, and captured it in a CUDA Graph, trimming another 6% (matching outputs across 576 test calls).
          </p>

          <span className="wm-step-kicker">Optimization 7 · Steps I04, I28 &amp; I32 (127.6 → 118.0 ms)</span>
          <h3>Merging parent and leaf rows at depth 4 into one 420-row path</h3>
          <p>
            At depth 4, the 3-frame sliding window shifts, so we have to run the transformer on 3 tokens per leaf. Expanding all 300 leaves directly would create 900 rows. Instead, 60 parents supply the first two window slots (120 unique rows) while the 300 leaves supply the third slot. Before step <code>I04</code>, we ran separate matrix multiplies and LayerNorms on the 120-row parent tensor and the 300-row child tensor at every layer. Steps <code>I04</code>, <code>I28</code>, and <code>I32</code> concatenated them into one 420-row residual stream and merged GEMM path, eliminating 22 residual and LayerNorm kernels per round and cutting latency from 127.6 ms to 118.0 ms.
          </p>

          <ConditioningAndMergeDiagram />

          <span className="wm-step-kicker">Optimization 8 · Steps I16, I20 &amp; I25</span>
          <h3>Zero-copy split-KV Triton attention and skipping depth-0 attention</h3>
          <p>
            Even with short attention, concatenating parent and child K/V caches before each attention op triggered roughly 90 tiny attention and copy kernels per round. In steps <code>I16</code> and <code>I25</code>, we wrote a short Triton attention kernel that reads the split K and V buffers directly in place without copying them into a contiguous tensor, adding another 1.05x gain.
          </p>
          <p>
            We also spotted a clean mathematical shortcut at depth 0 (step <code>I20</code>). Depth 0 has a context length of 1 token (the initial camera latent). When self-attention has only one key, <code>softmax([score])</code> is always <code>1.0</code>, so the output is always <code>V</code> directly:
          </p>

          <pre>
            <code>{`# Step I20: at depth 0, sequence length T == 1
# softmax(q @ k.T / sqrt(d)) == [1.0], so attention(q, k, v) == v
# We skip the Q projection, dot product, and softmax completely (bit-identical).
v = linear_v(x_norm)
attn_out = out_proj(v)`}</code>
          </pre>

          <span className="wm-step-kicker">Optimization 9 · Steps I08, I18, I26, I27, I30 &amp; I35 (118.0 → 97.8 ms)</span>
          <h3>Custom narrow FP32 CUDA kernels, cp.async pipelining, and cuBLASLt search</h3>
          <p>
            At depths 0 through 3, our matrix multiplies had only 30, 60, or 180 rows. Standard cuBLASLt kernels are tuned for much larger shapes and paid a fixed floor near 7 us per launch across 83 small sites per round (roughly 20% of a round).
          </p>
          <p>
            We attacked these narrow matrix multiplies from three angles. First, the default cuBLASLt heuristic checked only 7 or 8 algorithms per shape. In steps <code>I08</code>, <code>I18</code>, and <code>I26</code>, we searched the full algorithm space for every shape in our planner and folded 65 split-K reduction kernels per round directly into the following kernel (1.03x).
          </p>
          <p>
            Second, for narrow shapes up to 192 rows (<code>I27</code>, <code>I30</code>), we wrote custom CUDA GEMM kernels (<code>narrow_linear_kernel</code>) tailored to the L4&apos;s SM layout and fused exact GELU into the epilogue. We could not use cuBLASLt&apos;s built-in GELU fusion (<code>I14</code>) because cuBLASLt implements a fast tanh approximation that pushed our plans past the <code>1e-5</code> check.
          </p>
          <p>
            Third, profiling showed our narrow CUDA kernels still spent time waiting on weight loads. In step <code>I35</code>, we built <code>narrow_linear_async_kernel</code> using 3- to 4-stage <code>cp.async</code> pipelines to overlap global-to-shared memory loads with FMA compute.
          </p>
          <p>
            Combined with Triton split-KV attention and the depth-0 skip, these kernel changes dropped latency from <strong>118.0 ms to 97.8 ms</strong>, cut total kernel launches per call from 16,899 to 7,569, and reduced memory copies from 554 down to 40.
          </p>

          <span className="wm-step-kicker">Optimization 10 · Step I45 (97.8 → 93.1 ms)</span>
          <h3>Pinning 27 MiB of depth-0 weights in the L4&apos;s L2 cache</h3>
          <p>
            After <code>I42</code>, one sneaky cache stall remained at the top of every CEM round. Depth 4 processes 420 rows per layer, and its activations swept the L4&apos;s 48 MiB L2 cache clean at the end of every round. When the next round started at depth 0, those narrow 30-row kernels suffered cold L2 misses and lost about 116 us per round reloading weights from DRAM.
          </p>

          <L2PinningDiagram />

          <p>
            In step <code>I45</code>, we used CUDA&apos;s persisting L2 access policy window (<code>cudaAccessPolicyWindow</code>) to pin the first 27 MiB of depth-0 weights in L2 so depth-4 traffic could not evict them. That single cache-management change trimmed another 5%, bringing our strict-FP32 single-call latency to <strong>93.1 ms</strong> (9.7x faster than 901.1 ms, 95% CI: 9.34x to 9.78x). We also tested 21, 24, 30, and 33 MiB (<code>I46</code>, <code>I49</code>), and 27 MiB stayed the sweet spot.
          </p>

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
              Macro FP32 latency ladder on one NVIDIA L4: from 901.1 ms compiled baseline to 354.1 ms (KV cache + CUDA Graph), 154.8 ms (TreeCEM), and 93.1 ms (final I45).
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
              Ablation waterfall from the 153.2 ms search tree through shared conditioning (I01), graphed encoder (I02), merged depth-4 projections (I04), custom kernels + Triton attention (I08 to I42), and 27 MiB L2 pinning (I45).
            </figcaption>
          </figure>

          <SectionDivider />

          <h2>5. Selective mixed BF16 (56 ms) and the startup break-even math</h2>

          <span className="wm-step-kicker">Optimization 11 · Mixed BF16 replay (878 → 56.3 ms)</span>
          <h3>Using Tensor Cores where they help and keeping FP32 where precision counts</h3>
          <p>
            Everything up to 93.1 ms stayed in strict FP32 with TF32 disabled so we could isolate algorithmic and kernel gains from precision changes. Once we wanted to unlock the L4&apos;s Tensor Cores in our portable root planner, we tested three reduced precisions: TF32, FP16, and mixed BF16.
          </p>
          <p>
            Naive precision drops backfired. Running the predictor in TF32 dropped PushT successes to 190/288 and failed our quality gate. FP16 failed on two separate L4 GPUs (193/288 and 192/288) because its narrow exponent range struggled with activation spikes inside the transformer. Mixed BF16 kept FP32&apos;s wide 8-bit exponent range. We ran only the transformer matrix multiplies in BF16 and kept the action encoder, prediction head, L2 cost calculation, and CEM Gaussian updates in FP32.
          </p>
          <p>
            On December 16, we timed all portable planners in one process on a single L4 across 30 shuffled sets on scenes 12, 6, and 20. On scene 12, median latency fell from <strong>877.76 ms</strong> (compiled FP32) to <strong>149.69 ms</strong> (public tree), <strong>115.32 ms</strong> (FP32 replay), and <strong>56.34 ms</strong> (mixed BF16 replay), a <strong>15.58x</strong> speedup over compiled FP32 while solving <strong>200/288</strong> PushT episodes.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/matched_l4.png"
                alt="Matched December 16 L4 benchmark comparing eager FP32, compiled FP32, public search tree, FP32 replay, and mixed BF16 replay across scenes 12, 6, and 20"
              />
            </div>
            <figcaption className="wm-figcaption">
              Matched single-process L4 comparison across scenes 12, 6, and 20 (30 shuffled sets each). Mixed BF16 replay reaches 56.34 ms on scene 12 (15.58x over compiled FP32 and 2.66x over the public tree).
            </figcaption>
          </figure>

          <div className="wm-wide">
            <BenchmarkExplorer />
          </div>

          <h3>The hidden cost: cold-start compile and graph-capture time</h3>
          <p>
            Warm latency numbers hide what happens on call number one. In a fresh container with an empty compiler cache, <code>torch.compile</code> plus CUDA Graph capture took 88.0 s for compiled FP32, 135.8 s for the public tree, 206.3 s for FP32 replay, and 213.2 s for BF16 replay. Eager FP32 returned its first plan in 1.35 s.
          </p>
          <p>
            If you run a long-lived robot controller that makes thousands of calls, you pay that compile cost once at boot and win by more than an order of magnitude afterward. If you run a short evaluation script of 40 calls and exit, eager mode finishes sooner. With a warm compiler cache on the same host, FP32 startup fell to 33.0 s for the public tree and 74.9 s for FP32 replay. Drag the slider below to check where each planner breaks even for your session length.
          </p>

          <div className="wm-wide">
            <StartupBreakEvenCalculator />
          </div>

          <SectionDivider />

          <h2>6. Serving 8 robots at once at the 72 W power cap</h2>
          <p>
            Even at 93 ms, one planning call leaves part of the L4 idle during narrow depths. We asked a second systems question: how many independent robots can one 72 W L4 serve simultaneously? We ran 31 throughput experiments (<code>T01</code> through <code>T31</code>) where each request in a batch has its own camera frames, goal image, random seed, and CEM distribution.
          </p>
          <p>
            At batch size 8 on scene 12, total batch time dropped from 7,166.2 ms (compiled baseline) to <strong>590.6 ms</strong> on L4 B (12.13x) and from 7,288.4 ms to <strong>610.0 ms</strong> on L4 C (11.95x). Sustained throughput climbed from 1.11 to <strong>13.60 calls/s</strong>, while peak allocated GPU memory shrank from 531 MiB to 505 MiB. Because the L4 sat near its 72 W power limit in both runs (70 W vs. 71 W), finishing 12x more plans per second cut energy per planning call from <strong>62.9 J down to 5.2 J</strong>.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/sweep.svg"
                alt="Batch-8 throughput comparison: 1.1 calls/s compiled baseline, 11.3 calls/s search tree, and 13.5 calls/s final T29 planner"
              />
            </div>
            <figcaption className="wm-figcaption">
              Batch-8 throughput on one NVIDIA L4 (strict FP32): our final batched planner (T29) reaches 13.55 calls/s, a 12.1x jump over the compiled baseline.
            </figcaption>
          </figure>

          <p>
            Two optimizations that worked great at batch size 1 hurt larger batches, which reminded us never to assume single-request tuning transfers directly to serving. First, running all 8 requests together at depth 4 blew past the 48 MiB L2 cache and caused heavy DRAM spills (58% of round time). Splitting only depth 4 into root groups of 2 requests while leaving depths 0 to 3 ungrouped (<code>T02</code>, <code>T27</code>, <code>T29</code>) kept the working set inside L2 and gave us our best batch-8 throughput.
          </p>
          <p>
            Second, keeping 27 MiB of L2 pinned for depth-0 weights left too little cache room for batched activations and slowed batch 16 by 4% (<code>T23</code>). Our serving planner enables L2 pinning only for batch size 1 (<code>T24</code>).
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
              System telemetry for batch-8 serving on the L4. Board power stays pinned near 70 to 71 W, memory drops slightly to 505 MiB, and energy per planning call falls by 12.1x (62.9 J to 5.2 J).
            </figcaption>
          </figure>

          <SectionDivider />

          <h2>7. Correctness, the round-6 tie-swap bug, and ideas we threw away</h2>
          <p>
            A fast robot planner is useless if it misses the target. On PushT, an episode counts as solved when the agent and T-block position errors fall below 20 and the block angle error falls below pi/9 after any command. Recorded expert demonstrations solve 96 of 96 starts, and zero actions solve 0 of 96.
          </p>
          <p>
            Because three solver seeds on the same starting board are correlated, we paired outcomes by episode and ran a 10,000-sample cluster bootstrap that resamples all 96 start states with their three seeds kept together. Both our strict-FP32 TreeCEM planner (196/288) and our mixed-BF16 planner (200/288) cleared the -7.5 percentage point lower-bound gate comfortably.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/tradeoff.svg"
                alt="Latency versus PushT task success across 288 trials showing passing FP32 and BF16 planners versus rejected TF32, FP16, and late3 configs"
              />
            </div>
            <figcaption className="wm-figcaption">
              Latency vs. PushT successes out of 288 episodes. Several fast configs (TF32, FP16, 20-round BF16, and the narrower late3 tree) dropped below our quality gate and were rejected.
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

          <div className="wm-aside warn">
            <p className="wm-aside-title">
              Debugging story: how a 1e-7 rounding difference caused a 0.62 action error
            </p>
            <p>
              During CPU testing of our batched planner, a four-root batch diverged by <strong>0.62064</strong> from the matching single-root plan. That looked like a serious memory bug. On a clean two-thread run, both versions agreed to <code>1.19e-7</code>, and feeding identical cost vectors reproduced every candidate across all 30 rounds.
            </p>
            <p>
              To prove what happened, we swapped the costs of two nearly tied candidates straddling the 30th-vs-31st elite cutoff in round 6, then let the remaining 24 rounds run normally. That tiny tie-swap reproduced the exact <code>0.62064</code> difference at the exact same action coordinate. In iterative CEM search, a single borderline candidate crossing the elite threshold shifts the Gaussian mean and sends later rounds into a different basin. That is why we enforce both strict per-step numerical checks and full 288-episode closed-loop tests.
            </p>
          </div>

          <p>
            Most of our 91 experiments ended up in the reject pile. Writing a fused Triton MLP in FP32 ran at 0.68x of cuBLAS; fusing depths 0 to 2 into one persistent kernel hit 0.88x even after 12 tuned variants because grid barriers cost nearly as much as kernel launches (<code>I58</code>); running conditioning on a second CUDA stream (<code>I13</code>, <code>I53</code>) slowed depth 0 because the L4 was already at its 72 W power limit and side-stream work lowered boost clocks; and 20-round BF16 passed on L4 A (198/288) only to fail on L4 E (193/288). You can filter our rejected ideas below.
          </p>

          <div className="wm-wide">
            <RejectedIdeasLog />
          </div>

          <SectionDivider />

          <h2>8. Other GPUs, our FPGA study, and what we learned</h2>
          <p>
            Our custom CUDA kernels and 27 MiB L2 pin were tuned for the NVIDIA L4, but the search tree and whole-call graph replay generalize cleanly. Single-scene checks on three other devices (kept separate from our headline L4 tables) showed 3.2x to 6.2x speedups without device-specific CUDA tuning:
          </p>

          <div className="wm-table-wrap wm-wide">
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

          <h3>What happened to our FPGA predictor idea?</h3>
          <p>
            Back in our October proposal, we wondered whether pairing a GPU image encoder with an FPGA dynamics predictor could beat a GPU-only planner. We built the RTL predictor, verified it in Verilator (passing 15 bit- and cycle-accurate tests, catching 18 of 18 injected arithmetic faults, and matching PyTorch within <code>3.50e-5</code>), and synthesized it with Yosys for an AMD VU47P.
          </p>
          <p>
            Moving elementwise math into a time-multiplexed unit shrank a 16-lane 8-bit-weight, 16-bit-activation core from 16,204 LUTs and 53 DSPs down to 3,990 LUTs and 24 DSPs (1.088% relative L2 error on 12 held-out scenes). Packing two 9-bit activations per DSP cut DSPs to 16 (4,489 LUTs), but relative error jumped to 3.992%. At an assumed 250 MHz clock, a 64-lane dual-MAC engine projected 394 ms for search before PCIe transfer or place-and-route. Because that is a synthesis projection and our L4 GPU already ran at 93 ms in FP32 and 56 ms in BF16, staying on the GPU was the clear win for this workload.
          </p>

          <h3>Four habits we are taking to our next GPU project</h3>
          <ol>
            <li>
              Re-profile the whole system after every win. Fixing attention exposed CPU launch overhead, fixing launches exposed repeated rollouts, and fixing rollouts exposed tiny matrix tiles and L2 eviction.
            </li>
            <li>
              Do not trust top-level GPU utilization. Our baseline showed 99.6% GPU busy while wasting 99.8% of every 64x64 attention tile on padded zeros.
            </li>
            <li>
              Look for reused computation before writing custom CUDA. Prefix sharing and KV caching gave us 5.8x before we wrote a single line of custom CUDA C++.
            </li>
            <li>
              Set a quality threshold before you start tuning. Having the 288-episode PushT gate locked in up front saved us from shipping TF32, FP16, <code>late3</code>, and 20-round BF16.
            </li>
          </ol>

          <SectionDivider />

          <h2 id="attachments">9. Attachments, code, and reproducing every number</h2>
          <p>
            If you want the full derivations, presentation deck, or raw JSON/CSV measurements behind every chart on this page, you can download our deliverables directly below or clone the MIT-licensed repository.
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
                    Full methodology, statistical confidence intervals, Nsight tables, and FPGA synthesis numbers.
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
                    Our 25-slide COMS E6998 talk walking through the four bottlenecks and PushT demo.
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
                    Archived Benchmark Measurements (37 KB)
                  </div>
                  <div className="wm-attachment-sub">
                    Raw CSVs and JSON timing logs from L4 B, L4 C, matched Dec 16 runs, and 288-episode PushT evaluations.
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
                    All 91 optimization steps (I01 to I60, T01 to T31)
                  </div>
                  <div className="wm-attachment-sub">
                    Every kept and rejected latency and throughput experiment recorded in order on GitHub.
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
                    TreeCEM Codebase &amp; Results Dashboard
                  </div>
                  <div className="wm-attachment-sub">
                    github.com/Samarth2709/treecem · MIT License · includes CPU verification scripts.
                  </div>
                </div>
              </div>
              <span className="wm-attachment-action">GitHub →</span>
            </a>
          </div>

          <p>
            You can verify all archived statistics on any CPU with NumPy, or rerun the matched December 16 comparison on an NVIDIA GPU:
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
              <strong>Team 25 (Columbia University, Fall 2026):</strong> Sayem Kamal (search tree, profiling, final repo assembly), Samarth Kumbla (L4 baseline and benchmarking, FP32 kernel tuning, batched serving), Jivin Yalamanchili (BF16 planner, Intel Arc port, verification and tests), and Samay Lakhani (precision and round sweeps, other GPUs, initial dashboard).
            </p>
            <p>
              Code and data released under the MIT License at{" "}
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
