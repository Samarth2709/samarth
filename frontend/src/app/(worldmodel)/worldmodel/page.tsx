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
            We profiled LeWorldModel on PushT, replaced 300 flat rollouts with a shared-prefix search tree, wrote custom narrow CUDA kernels, and learned which speedups broke robot control.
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
                December 18, 2026 · 11 min read · MIT License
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
            on PushT, where a blue circular robot pushes a gray T-shaped block onto a green target using only camera images.
          </p>
          <p>
            On paper, the model looks tiny: a Vision Transformer image encoder and a 6-layer dynamics predictor with a 3-frame context window. Even so, one compiled FP32 planning call took <strong>901 ms</strong> on an NVIDIA L4. Waiting almost a full second before every move is way too slow for a robot.
          </p>
          <p>
            Over 91 logged experiments, we cut a single planning call to <strong>93.1 ms</strong> in FP32 (9.7x faster) and <strong>56.3 ms</strong> in selective mixed BF16 (15.6x faster), while keeping the pretrained weights untouched and solving the same share of PushT episodes. Below is the exact path we took from profiler trace to custom kernels so you can follow along and reuse the same techniques on your own GPU workloads.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-video"
                src="/worldmodel/treecem-pusht-demo.gif"
                alt="Animated PushT replay comparing compiled baseline at 901 ms per call on the left against TreeCEM at 93 ms per call on the right"
                width={960}
                height={510}
              />
            </div>
            <figcaption className="wm-figcaption">
              Side-by-side PushT replay using our recorded L4 timings: compiled baseline at 901 ms per call (left) vs. TreeCEM at 93 ms (right). TreeCEM places the T-block on the green target in 0.47 s while the baseline is still planning move 2 of 5.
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
            Before changing any code, we mapped out what one planning call computes. The robot receives two 224x224 RGB images: its current camera view and the goal frame. A Vision Transformer encodes each image into a 192-dimensional latent vector. From there, the planner never looks at pixels again. It searches inside latent space using the Cross-Entropy Method (CEM).
          </p>
          <p>
            In each CEM round, the solver samples 300 candidate action plans, where each plan spans 5 latent steps. The 6-layer transformer predicts the future latent state step by step for all 300 plans, scores each final state against the goal vector with L2 distance, keeps the top 30 elites, and refits its Gaussian sampling distribution. Repeating that loop for 30 rounds adds up to 45,000 predicted states for a single move.
          </p>

          <WorldModelLoopDiagram />

          <SectionDivider />

          <h2>1. First, we profiled the baseline with Nsight Systems</h2>
          <p>
            Our first check was an Nsight Systems trace of the compiled FP32 planner on an NVIDIA L4. One number caught us off guard right away: during search, the GPU was busy 99.6% of the time. If we had stopped at <code>nvidia-smi</code> utilization, we would have assumed the card was saturated and walked away.
          </p>
          <p>
            Looking inside the trace told a very different story. Image encoding took only 14.1 ms out of 861 ms (1.6%). Even making the vision encoder instantaneous would leave an 846 ms wait. Inside search, a single PyTorch FlashAttention kernel spent <strong>507.6 ms</strong>, or 60% of all GPU time, across 924 launches. Matrix multiplies took most of the rest.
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
              Nsight Systems GPU time breakdown across three stages of the project. Attention drops from 507.6 ms in the baseline to 2.6 ms in our final FP32 planner, leaving matrix multiplies at 87% of remaining GPU time.
            </figcaption>
          </figure>

          <p>
            Profiling after each fix became our main loop. Every time we crushed one bottleneck, a new one rose to the top: oversized attention tiles, CPU launch overhead, repeated rollout prefixes, and tiny matrix kernels that underused the GPU.
          </p>

          <div className="wm-wide">
            <KernelProfileInspector />
          </div>

          <SectionDivider />

          <h2>2. Fixing attention and launch overhead without changing a single plan</h2>
          <p>
            Before touching the search algorithm itself, we wanted to see how much speed we could recover while producing the exact same robot plans. Three fixes took us from 901 ms down to 354 ms (2.54x), with identical PushT trajectories on all 288 trials.
          </p>

          <span className="wm-step-kicker">Direct short attention</span>
          <h3>Replacing a 64x64 library tile with direct 3-token math</h3>
          <p>
            In LeWorldModel, each rollout step is one token, and the predictor attends over at most 3 tokens. That means our attention score matrix is at most 3x3. PyTorch&apos;s scaled dot-product attention dispatched a general-purpose CUTLASS FlashAttention kernel designed for long sequences with 64x64 tiles. Whether we passed it 1, 2, or 3 tokens, that kernel paid the same 0.55 ms per launch, spending 99.8% of every tile on padded zeros across 924 launches per call.
          </p>

          <AttentionTileDiagram />

          <p>
            Because sequence length never exceeds 3, we bypassed the tiled kernel and computed the exact attention formula directly for 1 to 3 keys:
          </p>

          <pre>
            <code>{`# Direct short attention for context length T <= 3 (exact same math)
# q: [B, H, 1, D],  k_ctx / v_ctx: [B, H, T, D]
scores = (q * k_ctx).sum(dim=-1) * scale           # [B, H, T], T in {1, 2, 3}
weights = torch.softmax(scores, dim=-1)             # [B, H, T]
out = (weights.unsqueeze(-1) * v_ctx).sum(dim=-2)  # [B, H, D]`}</code>
          </pre>

          <p>
            Removing the 64x64 padding immediately collapsed attention from 508 ms down to roughly 3 ms per call while choosing the exact same plans.
          </p>

          <span className="wm-step-kicker">KV caching</span>
          <h3>Caching keys and values across rollout steps</h3>
          <p>
            The original planner had no KV cache. At step 1 it projected token 1; at step 2 it recomputed token 1 from scratch alongside token 2; at step 3 it recomputed tokens 1 and 2 again. Just like an LLM decode loop, we stored each step&apos;s K and V tensors into fixed cache slots across the growing prefix (depths 0, 1, and 2) so every latent state is projected once and reused without concatenation copies.
          </p>

          <KvCacheDiagram />

          <p>
            One detail tripped us up until we inspected the predictor&apos;s positional embeddings. Because the model uses a 3-frame sliding window, depths 3 and 4 shift the window forward by one slot. Once the window shifts, an older token moves to a new slot index and receives a different positional embedding, so we cannot blindly reuse its old cached K and V. Handling those two shifted steps separately kept the math exact and set us up cleanly for the search tree.
          </p>

          <span className="wm-step-kicker">Whole-loop CUDA Graph</span>
          <h3>Why short attention + KV cache gave only 1.1x until we graphed all 30 rounds</h3>
          <p>
            When we timed short attention and KV caching on their own, we got a surprise: end-to-end latency improved by only <strong>1.1x</strong>. We had removed hundreds of milliseconds of GPU math, yet wall time barely budged.
          </p>
          <p>
            Nsight Systems showed why. Once the slow attention kernel disappeared, the remaining work was thousands of tiny microsecond-scale kernels. Even with compiled individual rounds, Python and the CPU still had to step in between rounds to dispatch work. The GPU finished each small kernel faster than the CPU could queue the next one.
          </p>

          <CudaGraphDiagram />

          <p>
            To take the CPU out of the loop, we preallocated static GPU buffers for the entire CEM state (actions, latents, KV caches, elite indices, mean, and standard deviation), kept random sampling on GPU, and captured all 30 CEM rounds into <strong>one CUDA Graph</strong>. Replaying the whole search takes a single host launch. Median latency dropped from <strong>901.1 ms to 354.1 ms (2.54x)</strong>, solving the exact same 198/288 PushT episodes as the baseline.
          </p>

          <SectionDivider />

          <h2>3. Turning 300 flat rollouts into a shared-prefix search tree</h2>
          <p>
            With attention fixed and launch overhead gone, our next profile pointed straight at the search algorithm. Flat CEM evaluates 300 completely independent 5-step plans every round, totaling 1,500 predictor evaluations per round. Early in a plan, many sampled actions are close together, yet we ran the full 6-layer transformer 300 separate times at step 0 and 300 separate times at step 1.
          </p>
          <p>
            We restructured the 300 trajectories into a shared-prefix search tree (TreeCEM). We split the 300 plans into 30 groups of 10. Each group shares its first two moves (depths 0 and 1, so only 30 unique nodes each). At depth 2, each branch splits into 2 sub-branches (60 unique nodes) that continue through depth 3 (60 nodes). At depth 4, each of those 60 branches fans out into 5 final moves to produce 300 distinct leaf trajectories.
          </p>

          <FlatVsTreeDiagram />

          <p>
            Summing the node counts across all five depths gives <code>30 + 30 + 60 + 60 + 300 = 480</code> unique nodes per round instead of <code>1,500</code>, cutting predictor work by <strong>68%</strong> while still scoring 300 complete plans and picking the top 30 elites at the leaves. Median latency fell from <strong>354.1 ms to 154.8 ms</strong> (5.82x over the compiled baseline).
          </p>

          <div className="wm-wide">
            <SearchTreeVisualizer />
          </div>

          <SectionDivider />

          <h2>4. From 155 ms to 93 ms in FP32: graph merges and L4 kernels</h2>
          <p>
            At 154.8 ms, we ran Nsight Compute on a full tree round to see why the L4 was still far from its peak. The L4 offers 30.3 TFLOP/s in FP32 and 300 GB/s of DRAM bandwidth, yet our tree round averaged only <strong>3.60 TFLOP/s</strong>, <strong>137 GB/s</strong>, 25% SM busy, and 27% occupancy.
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
              High GPU utilization does not mean high efficiency. After the tree, we were launching over 16,000 tiny kernels per call averaging 8 us each, and every small matrix multiply paid a fixed launch and scheduling floor.
            </p>
          </blockquote>

          <p>
            Every optimization from 155 ms down to 93 ms kept the exact FP32 search math and focused on two goals: fusing tiny ops into larger batches and replacing cuBLAS where narrow matrices underused the GPU.
          </p>

          <span className="wm-step-kicker">Shared action conditioning (153 → 136 ms)</span>
          <h3>Projecting all 480 unique actions once per round</h3>
          <p>
            Each transformer layer uses adaptive LayerNorm (AdaLN) conditioned on the robot&apos;s action. Originally, the planner projected actions repeatedly inside every depth and layer, spending roughly 9% of each round on 720 repeated rows. Because a TreeCEM round has only 480 distinct action vectors, we projected all 480 unique actions in one batched matrix multiply at the start of the round to produce the scale and shift parameters for all 6 layers at once, then replaced scattered <code>stack</code> calls with one flat <code>index_select</code>. That single pass gave a 1.13x speedup.
          </p>

          <span className="wm-step-kicker">Graphed image encoder (136 → 128 ms)</span>
          <h3>Removing eager overhead once search got fast</h3>
          <p>
            When search took 846 ms, spending 14 ms in the image encoder barely registered. Once search shrank below 140 ms, eager image encoding grew to over 6% of total time. Stacking the current and goal frames into a batch of 2, compiling the Vision Transformer, and capturing it in a CUDA Graph trimmed another 6%.
          </p>

          <span className="wm-step-kicker">Depth-4 merge (128 → 118 ms)</span>
          <h3>Combining 120 parent rows and 300 leaf rows into one 420-row path</h3>
          <p>
            At depth 4, the shifted 3-frame window needs 3 tokens per leaf. Expanding all 300 leaves naively would create 900 rows. Instead, 60 parents supply the first two window slots (120 unique rows) while the 300 leaves supply the third slot. Running separate matrix multiplies and LayerNorms on the 120-row parent tensor and the 300-row leaf tensor doubled launches at every layer. Running LayerNorm on each side before merging and concatenating them into one 420-row residual stream and GEMM path cut out 22 LayerNorm and residual kernels per round, dropping latency from 127.6 ms to 118.0 ms.
          </p>

          <ConditioningAndMergeDiagram />

          <span className="wm-step-kicker">Zero-copy attention &amp; depth-0 skip</span>
          <h3>Split-KV Triton attention, strided outputs, and skipping 1-key attention</h3>
          <p>
            Even with short attention, concatenating parent and child KV buffers before attention and rearranging outputs afterward triggered roughly 90 small kernels and copies per round. We wrote a short Triton attention kernel that reads the split K and V buffers directly in place, and wrote the merged attention output straight into strided rows that feed directly into cuBLASLt without extra copy kernels.
          </p>
          <p>
            We also caught a clean mathematical shortcut at depth 0. Depth 0 has a context length of 1 token (the initial camera latent). When self-attention has only one key, <code>softmax([score])</code> is always <code>1.0</code>, so the output is always <code>V</code> directly:
          </p>

          <pre>
            <code>{`# At depth 0, sequence length T == 1
# softmax(q @ k.T / sqrt(d)) == [1.0], so attention(q, k, v) == v
# We skip the Q projection, dot product, and softmax completely (bit-identical).
v = linear_v(x_norm)
attn_out = out_proj(v)`}</code>
          </pre>

          <span className="wm-step-kicker">Custom narrow CUDA kernels &amp; cuBLASLt search (118 → 98 ms)</span>
          <h3>Beating cuBLAS on 30- to 180-row matrices</h3>
          <p>
            At depths 0 through 3, our matrix multiplies had only 30, 60, or 180 rows. Standard cuBLASLt kernels are built for much larger shapes and hit a roughly 7 us floor across 83 narrow sites per round (about 20% of a round).
          </p>
          <p>
            We tackled these small GEMMs three ways. First, cuBLASLt&apos;s default heuristic only inspected 7 or 8 algorithms per shape; searching the full algorithm space, tuning the heaviest sites inside a full CEM round where cache state matches real runs, and folding 65 split-K reduction kernels per round directly into the next op saved another 4% to 5%.
          </p>
          <p>
            Second, for narrow shapes up to 192 rows, we wrote custom FP32 CUDA kernels matched to the L4&apos;s SM layout and fused exact GELU into the epilogue. We could not use cuBLASLt&apos;s built-in GELU fusion because cuBLASLt implements a fast tanh approximation that changed chosen plans.
          </p>
          <p>
            Third, profiling showed our narrow kernels still spent time waiting on weight loads. Adding 3- to 4-stage <code>cp.async</code> software pipelines overlapped global-to-shared memory loads with FMA compute. Together with split-KV attention and the depth-0 skip, these kernel changes brought latency down from <strong>118.0 ms to 97.8 ms</strong>, cut kernel launches per call by more than half, and cut memory copies from 554 down to 40.
          </p>

          <span className="wm-step-kicker">L2 cache weight pinning (98 → 93 ms)</span>
          <h3>Stopping depth 4 from evicting depth-0 weights out of L2</h3>
          <p>
            One sneaky stall remained at the top of every CEM round. Depth 4 processes 420 rows per layer, and its activations swept the L4&apos;s 48 MiB L2 cache clean at the end of each round. When the next round started at depth 0, those narrow 30-row kernels hit cold L2 misses and lost about 116 us per round reloading weights from DRAM.
          </p>

          <L2PinningDiagram />

          <p>
            Using CUDA&apos;s persisting L2 access policy window (<code>cudaAccessPolicyWindow</code>), we pinned the first 27 MiB of depth-0 weights in L2 so depth-4 traffic could not evict them. That single cache tweak trimmed another 5%, taking our FP32 single-call latency to <strong>93.1 ms</strong> (9.7x faster than the 901.1 ms baseline).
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
              FP32 latency ladder on one NVIDIA L4: from 901.1 ms compiled baseline to 354.1 ms (KV cache + CUDA Graph), 154.8 ms (TreeCEM), and 93.1 ms (custom kernels + L2 pinning).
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
              Step-by-step drop from the 153.2 ms search tree through shared conditioning, graphed encoder, merged depth-4 projections, custom kernels + Triton attention, and 27 MiB L2 pinning.
            </figcaption>
          </figure>

          <SectionDivider />

          <h2>5. Selective mixed BF16 (56 ms) and the startup break-even math</h2>
          <p>
            Everything down to 93.1 ms stayed in FP32 so we could separate algorithmic and kernel gains from precision changes. Next, we tested three lower-precision modes to unlock the L4&apos;s Tensor Cores in our portable planner: TF32, FP16, and mixed BF16.
          </p>
          <p>
            Naive precision drops backfired. Running the predictor in TF32 dropped PushT wins to 190/288, and FP16 dropped to 192/288 because its narrow exponent range struggled with activation spikes inside the transformer. Mixed BF16 kept FP32&apos;s full 8-bit exponent range. We ran only the transformer matrix multiplies in BF16 and left the action encoder, prediction head, L2 cost calculation, and CEM Gaussian updates in FP32. That dropped median latency from <strong>877.8 ms to 56.3 ms (15.6x faster)</strong> while solving <strong>200/288</strong> PushT episodes.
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
              Portable planner comparison on one L4. Mixed BF16 replay reaches 56.3 ms (15.6x over compiled FP32 and 2.66x over the public tree).
            </figcaption>
          </figure>

          <div className="wm-wide">
            <BenchmarkExplorer />
          </div>

          <h3>The hidden cost: cold-start compile and graph-capture time</h3>
          <p>
            Warm latency hides what happens on call number one. With an empty compiler cache, compilation and CUDA Graph capture took 88 s for compiled FP32, 136 s for the public tree, 206 s for FP32 replay, and 213 s for BF16 replay, compared to 1.35 s for eager mode.
          </p>
          <p>
            In a long-lived robot controller that boots once and runs thousands of planning calls, graph replay wins by more than an order of magnitude (BF16 replay passes the public tree after about 830 cold calls). In a short 40-call evaluation script, eager mode finishes sooner. Drag the slider below to check where each planner breaks even for your session length.
          </p>

          <div className="wm-wide">
            <StartupBreakEvenCalculator />
          </div>

          <SectionDivider />

          <h2>6. Serving 8 robots at once at the 72 W power cap</h2>
          <p>
            Even at 93 ms, one planning call leaves part of the L4 idle during narrow depths. We asked a second systems question: how many independent robots can one 72 W L4 serve together, where every request in the batch has its own camera frames, goal image, random seed, and CEM distribution?
          </p>
          <p>
            At batch size 8, total batch time dropped from 7,166 ms to <strong>591 ms (12.1x faster)</strong>, lifting sustained throughput from 1.11 to <strong>13.55 calls/s</strong> while peak allocated GPU memory fell slightly from 531 MiB to 505 MiB. Because the L4 sat right near its 72 W power limit in both runs (70 W vs. 71 W), finishing 12x more plans per second cut energy per planning call from <strong>62.9 J down to 5.2 J</strong>.
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/sweep.svg"
                alt="Batch-8 throughput comparison: 1.1 calls/s compiled baseline, 11.3 calls/s search tree, and 13.5 calls/s final batched planner"
              />
            </div>
            <figcaption className="wm-figcaption">
              Batch-8 throughput on one NVIDIA L4 (FP32): our final batched planner reaches 13.55 calls/s, a 12.1x jump over the compiled baseline.
            </figcaption>
          </figure>

          <p>
            Optimizing for batched serving taught us that single-call tuning does not carry over automatically. Porting split-KV Triton attention and strided outputs to batched mode gave our biggest jump (+13% to +15%), and we picked up extra gains by sharing depth-3 window rows across the batch, computing early window slots ahead of time during depths 1 and 2 (an idea that ran 1% slower at batch 1), caching cuBLASLt algorithm picks to disk so run-to-run picker drift stopped adding several percent of noise, and adding CUTLASS GEMM candidates for wider batched matrices (even though CUTLASS lost at batch 1).
          </p>
          <p>
            Two single-call wins reversed at batch 8 and 16. First, running all 8 requests together at depth 4 blew past the 48 MiB L2 cache and caused heavy DRAM spills (58% of round time); splitting only depth 4 into pairs while keeping depths 0 to 3 batched kept the working set inside L2. Second, keeping 27 MiB of L2 pinned for depth-0 weights starved batched activations and slowed batch 16 by 4%, so our serving planner enables L2 pinning only at batch size 1.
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
              Batch-8 serving telemetry on the L4. Board power stays pinned near 70 to 71 W, peak memory drops to 505 MiB, and energy per planning call drops 12.1x (62.9 J to 5.2 J).
            </figcaption>
          </figure>

          <SectionDivider />

          <h2>7. Correctness, the round-6 tie-swap bug, and ideas we threw away</h2>
          <p>
            Across 288 PushT trials, our FP32 TreeCEM planner solved 196/288 episodes and mixed BF16 solved 200/288, right alongside the 198/288 baseline. Several fast alternatives looked appealing on timing charts until closed-loop robot evaluation knocked them out: TF32 (190/288), FP16 (192/288), a narrower tree that delayed splitting (183/288), and 20-round BF16 (which passed on one card and dropped to 193/288 on another).
          </p>

          <figure className="wm-figure wm-wide">
            <div className="wm-media-frame">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                className="wm-chart-img"
                src="/worldmodel/charts/tradeoff.svg"
                alt="Latency versus PushT task success across 288 trials showing passing FP32 and BF16 planners versus rejected TF32, FP16, and narrower tree configs"
              />
            </div>
            <figcaption className="wm-figcaption">
              Latency vs. PushT wins out of 288 episodes. TF32, FP16, 20-round BF16, and narrower trees all fell short and were rejected.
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
              Debugging story: how a 1e-7 rounding shift caused a 0.62 action jump
            </p>
            <p>
              During testing of our batched planner, a batched trajectory diverged by <strong>0.62</strong> from the single-root plan. That looked like a serious memory bug. When we inspected the intermediate tensors, both versions agreed to <code>1.2e-7</code> up through round 6, where two nearly tied candidates straddled the 30th-vs-31st elite cutoff.
            </p>
            <p>
              To prove what happened, we manually swapped those two candidate costs in round 6 and let the remaining 24 rounds run normally. That single tie-swap reproduced the exact <code>0.62</code> jump at the exact same action coordinate. In iterative CEM, one borderline candidate crossing the elite threshold shifts the Gaussian mean and sends later rounds into a different basin.
            </p>
          </div>

          <p>
            Most of our 91 experiments ended up in the reject pile. Writing a fused Triton MLP in FP32 ran at 0.68x of cuBLAS; fusing depths 0 to 2 into one persistent kernel hit 0.88x even after 12 tuned variants because grid barriers cost nearly as much as kernel launches; running conditioning on a second CUDA stream slowed depth 0 because the L4 was already at its 72 W power cap and lowered boost clocks; and L2 discard hints added overhead without cutting DRAM writes. Filter the rejected attempts below.
          </p>

          <div className="wm-wide">
            <RejectedIdeasLog />
          </div>

          <SectionDivider />

          <h2>8. Other GPUs, our FPGA study, and what we learned</h2>
          <p>
            Our custom CUDA kernels and 27 MiB L2 pin target the NVIDIA L4, but the search tree and whole-call graph replay generalize cleanly. Without device-specific CUDA tuning, we measured 3.2x to 6.2x speedups on three other GPUs:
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
            Early in the semester, we wondered whether pairing a GPU image encoder with an FPGA dynamics predictor could beat a GPU-only planner. We built and synthesized a quantized RTL predictor, shrinking a 16-lane core by moving elementwise ops into a time-multiplexed unit while keeping relative error around 1.1%. Even before PCIe transfer or place-and-route overhead, a 64-lane dual-MAC engine at 250 MHz projected 394 ms per search. Since our L4 GPU already ran at 93 ms in FP32 and 56 ms in BF16, staying on the GPU was the clear winner.
          </p>

          <h3>Four habits we are taking to our next GPU project</h3>
          <ol>
            <li>
              Re-profile the whole system after every win. Fixing attention exposed CPU launch overhead, fixing launches exposed repeated prefixes, and fixing prefixes exposed narrow matrix tiles and L2 eviction.
            </li>
            <li>
              Do not trust top-level GPU utilization. Our baseline showed 99.6% GPU busy while filling 99.8% of every 64x64 attention tile with padded zeros.
            </li>
            <li>
              Look for redundant math before writing custom CUDA. KV caching, whole-loop CUDA Graphs, and prefix sharing gave us 5.8x before we wrote a single line of custom CUDA C++.
            </li>
            <li>
              Check end-to-end task accuracy early. Evaluating full PushT episodes saved us from shipping TF32, FP16, narrower trees, and 20-round BF16.
            </li>
          </ol>

          <SectionDivider />

          <h2 id="attachments">9. Attachments &amp; code</h2>
          <p>
            If you want the full derivations, presentation deck, or raw timing logs behind every chart on this page, download our deliverables below or browse the MIT-licensed repository.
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
                    Full derivations, Nsight tables, statistical intervals, and FPGA synthesis numbers.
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
                    Our 25-slide talk walking through the four bottlenecks and PushT demo.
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
                    TreeCEM Codebase &amp; Results Dashboard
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
              Team 25 (Columbia University): Samarth Kumbla, Sayem Kamal, Jivin Yalamanchili, and Samay Lakhani. Code and data released under the MIT License at{" "}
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
