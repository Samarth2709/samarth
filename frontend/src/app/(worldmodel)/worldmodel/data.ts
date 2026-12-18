export interface KernelEntry {
  name: string;
  runs: number;
  avgUs: number;
  totalMs: number;
  sharePct: number;
  custom?: boolean;
}

export interface ProfileSnapshot {
  id: "baseline" | "tree" | "final";
  label: string;
  gpuMs: number;
  kernels: number;
  avgUs: number;
  idlePct: number;
  summary: string;
  topKernels: KernelEntry[];
}

export const PROFILE_SNAPSHOTS: ProfileSnapshot[] = [
  {
    id: "baseline",
    label: "Compiled baseline",
    gpuMs: 846.4,
    kernels: 6047,
    avgUs: 67.3,
    idlePct: 0.4,
    summary:
      "One Flash-style attention kernel burns 60% of GPU time because every CEM round recomputes attention over the same early steps for all 300 paths.",
    topKernels: [
      {
        name: "fmha_cutlassF_f32_aligned_64x64_rf_sm80",
        runs: 924,
        avgUs: 549.4,
        totalMs: 507.6,
        sharePct: 60,
      },
      {
        name: "ampere_sgemm_128x32_tn",
        runs: 2072,
        avgUs: 59.1,
        totalMs: 122.5,
        sharePct: 14,
      },
      {
        name: "ampere_sgemm_64x64_tn",
        runs: 1650,
        avgUs: 53.8,
        totalMs: 88.7,
        sharePct: 10,
      },
      {
        name: "ampere_sgemm_128x64_tn",
        runs: 750,
        avgUs: 93.5,
        totalMs: 70.1,
        sharePct: 8,
      },
      {
        name: "ampere_sgemm_32x128_tn",
        runs: 390,
        avgUs: 23.5,
        totalMs: 9.2,
        sharePct: 1,
      },
    ],
  },
  {
    id: "tree",
    label: "Prefix tree (FP32)",
    gpuMs: 132.7,
    kernels: 5480,
    avgUs: 7.6,
    idlePct: 2.3,
    summary:
      "Once the prefix tree eliminates repeated early steps, total GPU time drops 6.4x, but the remaining work fractures into 5,480 short kernels averaging 7.6 us each.",
    topKernels: [
      {
        name: "Matrix multiplies (282 kernels / round, NCU)",
        runs: 8460,
        avgUs: 10.6,
        totalMs: 89.7,
        sharePct: 68,
      },
      {
        name: "Elementwise ops (151 kernels / round, NCU)",
        runs: 4530,
        avgUs: 5.1,
        totalMs: 23.1,
        sharePct: 17,
      },
      {
        name: "LayerNorm & reductions (113 kernels / round, NCU)",
        runs: 3390,
        avgUs: 4.9,
        totalMs: 16.6,
        sharePct: 13,
      },
      {
        name: "Host & memory copy overhead inside trace",
        runs: 554,
        avgUs: 6.0,
        totalMs: 3.3,
        sharePct: 2,
      },
    ],
  },
  {
    id: "final",
    label: "Final strict FP32 (I45)",
    gpuMs: 83.3,
    kernels: 3706,
    avgUs: 10.9,
    idlePct: 1.3,
    summary:
      "Fused attention, merged depth-4 projections, and our custom narrow FP32 kernels cut launch count by 32% vs. the first tree and bring matrix multiplies to 87% of summed kernel time.",
    topKernels: [
      {
        name: "ampere_sgemm_128x64_tn",
        runs: 522,
        avgUs: 36.3,
        totalMs: 19.0,
        sharePct: 23,
      },
      {
        name: "ampere_sgemm_64x64_tn",
        runs: 390,
        avgUs: 28.9,
        totalMs: 11.3,
        sharePct: 14,
      },
      {
        name: "narrow_linear_async_kernel (custom CUDA)",
        runs: 660,
        avgUs: 11.2,
        totalMs: 7.4,
        sharePct: 9,
        custom: true,
      },
      {
        name: "ampere_sgemm_128x128_tn",
        runs: 90,
        avgUs: 62.2,
        totalMs: 5.6,
        sharePct: 7,
      },
      {
        name: "narrow_linear_kernel (custom CUDA)",
        runs: 540,
        avgUs: 9.3,
        totalMs: 5.0,
        sharePct: 6,
        custom: true,
      },
    ],
  },
];

export const ROOFLINE_ROWS = [
  {
    kind: "Norm",
    kernels: 113,
    tflops: 0.17,
    dramGbs: 139,
    ai: 1.2,
    smBusy: 8,
    occupancy: 24,
  },
  {
    kind: "Elementwise",
    kernels: 151,
    tflops: 0.41,
    dramGbs: 155,
    ai: 2.6,
    smBusy: 9,
    occupancy: 30,
  },
  {
    kind: "Matrix multiply",
    kernels: 282,
    tflops: 4.78,
    dramGbs: 134,
    ai: 35.7,
    smBusy: 32,
    occupancy: 27,
  },
  {
    kind: "Whole round",
    kernels: 548,
    tflops: 3.6,
    dramGbs: 137,
    ai: 26.2,
    smBusy: 25,
    occupancy: 27,
  },
];

export interface TreeDepthInfo {
  depth: number;
  flatNodes: number;
  treeNodes: number;
  contextLen: string;
  windowNote: string;
  keyOpt: string;
}

export const TREE_DEPTHS: TreeDepthInfo[] = [
  {
    depth: 0,
    flatNodes: 300,
    treeNodes: 30,
    contextLen: "1 token (initial observation)",
    windowNote:
      "Every branch starts from the same encoded observation. With only one key in context, self-attention always returns V directly.",
    keyOpt:
      "I20 skips the Q projection and attention math completely (bit-identical). I45 pins 27 MiB of depth-0 weights in L2 so each new round stops hitting a cold cache.",
  },
  {
    depth: 1,
    flatNodes: 300,
    treeNodes: 30,
    contextLen: "2 tokens (growing KV cache)",
    windowNote:
      "Each of the 30 root branches extends one step forward. Keys and values from depth 0 stay valid without recomputation.",
    keyOpt:
      "I27 and I35 run custom 30-row FP32 kernels with fused exact GELU and 3-to-4-stage cp.async pipelining instead of paying cuBLAS's ~7 us launch floor.",
  },
  {
    depth: 2,
    flatNodes: 300,
    treeNodes: 60,
    contextLen: "3 tokens (full 3-frame window)",
    windowNote:
      "Each branch splits into 2 children (60 nodes). The 3-frame context fills up, and K/V slots are read in place.",
    keyOpt:
      "I16 and I25 read split K/V pieces directly inside a Triton short-attention kernel, avoiding K/V concatenation copies.",
  },
  {
    depth: 3,
    flatNodes: 300,
    treeNodes: 60,
    contextLen: "3 tokens (sliding window shifts)",
    windowNote:
      "Once the 3-frame window slides, token positions shift so earlier cached K/V can no longer be reused as-is. Parent and child slots now share shifted rows.",
    keyOpt:
      "I30 adds custom FP32 kernels up to 192 rows for the 180-row depth-3 window projections; T27 stops grouping depth 3 in batched mode to recover SM utilization.",
  },
  {
    depth: 4,
    flatNodes: 300,
    treeNodes: 300,
    contextLen: "3 tokens (2 parent slots + 1 child slot)",
    windowNote:
      "Each of the 60 depth-3 nodes fans out into 5 leaves, scoring 300 complete trajectories. Two window slots come from the 60 parents (120 rows) and one from the 300 leaves.",
    keyOpt:
      "I04 and I32 merge the 120 parent rows and 300 child rows into one 420-row GEMM and residual stream. In batched serving, T29 splits depth 4 into groups of 2 requests so activations fit in L2.",
  },
];

export interface LadderStep {
  label: string;
  stage: string;
  ms: number;
  p95Ms?: number;
  speedupVsBaseline: number;
  tone: "slate" | "blue" | "teal";
  note: string;
}

export const STRICT_FP32_LADDER: LadderStep[] = [
  {
    label: "Compiled baseline (flat)",
    stage: "Baseline",
    ms: 901.1,
    p95Ms: 923.6,
    speedupVsBaseline: 1.0,
    tone: "slate",
    note: "torch.compile FP32, TF32 off",
  },
  {
    label: "Cached flat + CUDA Graph",
    stage: "Same search",
    ms: 354.1,
    p95Ms: 362.5,
    speedupVsBaseline: 2.54,
    tone: "slate",
    note: "2.54x, identical 198/288 outcomes",
  },
  {
    label: "Shared-prefix tree",
    stage: "TreeCEM",
    ms: 154.8,
    p95Ms: 159.2,
    speedupVsBaseline: 5.82,
    tone: "blue",
    note: "480 nodes/round vs. 1,500",
  },
  {
    label: "+ Hoisted action conditioning (I01)",
    stage: "Ablation",
    ms: 135.7,
    p95Ms: 137.4,
    speedupVsBaseline: 6.64,
    tone: "blue",
    note: "1.13x over tree (from 153.2 ms ref)",
  },
  {
    label: "+ Graphed image encoder (I02)",
    stage: "Ablation",
    ms: 127.6,
    p95Ms: 129.2,
    speedupVsBaseline: 7.06,
    tone: "blue",
    note: "1.06x step gain",
  },
  {
    label: "+ Merged depth-4 projections (I04)",
    stage: "Ablation",
    ms: 118.0,
    p95Ms: 119.1,
    speedupVsBaseline: 7.64,
    tone: "blue",
    note: "1.08x step gain",
  },
  {
    label: "+ Custom narrow kernels & Triton attn",
    stage: "Ablation",
    ms: 97.8,
    p95Ms: 100.2,
    speedupVsBaseline: 9.21,
    tone: "blue",
    note: "1.21x step gain (I08-I42)",
  },
  {
    label: "+ 27 MiB L2 weight pin (I45 final)",
    stage: "Final FP32",
    ms: 93.1,
    p95Ms: 100.0,
    speedupVsBaseline: 9.68,
    tone: "blue",
    note: "9.7x headline (9.34x to 9.78x CI)",
  },
];

export interface MatchedSceneRow {
  planner: string;
  precision: string;
  medianMs: number;
  p95Ms: number;
  vsCompiled: number;
  vsTree: number;
  firstCallS: number | null;
  successes: number;
  tone: "slate" | "blue" | "teal";
}

export const MATCHED_DEC16_BY_SCENE: Record<"12" | "6" | "20", MatchedSceneRow[]> = {
  "12": [
    {
      planner: "Eager baseline",
      precision: "FP32",
      medianMs: 911.82,
      p95Ms: 929.14,
      vsCompiled: 0.96,
      vsTree: 0.16,
      firstCallS: 1.35,
      successes: 198,
      tone: "slate",
    },
    {
      planner: "Compiled baseline",
      precision: "FP32",
      medianMs: 877.76,
      p95Ms: 891.28,
      vsCompiled: 1.0,
      vsTree: 0.17,
      firstCallS: 87.97,
      successes: 198,
      tone: "slate",
    },
    {
      planner: "Public search tree",
      precision: "FP32",
      medianMs: 149.69,
      p95Ms: 152.49,
      vsCompiled: 5.86,
      vsTree: 1.0,
      firstCallS: 135.83,
      successes: 196,
      tone: "blue",
    },
    {
      planner: "Tree + shared work replay",
      precision: "FP32",
      medianMs: 115.32,
      p95Ms: 117.09,
      vsCompiled: 7.61,
      vsTree: 1.3,
      firstCallS: 206.26,
      successes: 196,
      tone: "blue",
    },
    {
      planner: "Tree + shared work replay",
      precision: "Mixed BF16",
      medianMs: 56.34,
      p95Ms: 58.37,
      vsCompiled: 15.58,
      vsTree: 2.66,
      firstCallS: 213.16,
      successes: 200,
      tone: "teal",
    },
  ],
  "6": [
    {
      planner: "Eager baseline",
      precision: "FP32",
      medianMs: 915.14,
      p95Ms: 924.32,
      vsCompiled: 0.96,
      vsTree: 0.16,
      firstCallS: null,
      successes: 198,
      tone: "slate",
    },
    {
      planner: "Compiled baseline",
      precision: "FP32",
      medianMs: 882.33,
      p95Ms: 886.52,
      vsCompiled: 1.0,
      vsTree: 0.17,
      firstCallS: null,
      successes: 198,
      tone: "slate",
    },
    {
      planner: "Public search tree",
      precision: "FP32",
      medianMs: 149.62,
      p95Ms: 151.66,
      vsCompiled: 5.9,
      vsTree: 1.0,
      firstCallS: null,
      successes: 196,
      tone: "blue",
    },
    {
      planner: "Tree + shared work replay",
      precision: "FP32",
      medianMs: 115.77,
      p95Ms: 117.22,
      vsCompiled: 7.62,
      vsTree: 1.29,
      firstCallS: null,
      successes: 196,
      tone: "blue",
    },
    {
      planner: "Tree + shared work replay",
      precision: "Mixed BF16",
      medianMs: 57.19,
      p95Ms: 59.26,
      vsCompiled: 15.43,
      vsTree: 2.62,
      firstCallS: null,
      successes: 200,
      tone: "teal",
    },
  ],
  "20": [
    {
      planner: "Eager baseline",
      precision: "FP32",
      medianMs: 911.71,
      p95Ms: 915.43,
      vsCompiled: 0.96,
      vsTree: 0.16,
      firstCallS: null,
      successes: 198,
      tone: "slate",
    },
    {
      planner: "Compiled baseline",
      precision: "FP32",
      medianMs: 878.86,
      p95Ms: 883.76,
      vsCompiled: 1.0,
      vsTree: 0.17,
      firstCallS: null,
      successes: 198,
      tone: "slate",
    },
    {
      planner: "Public search tree",
      precision: "FP32",
      medianMs: 147.72,
      p95Ms: 150.19,
      vsCompiled: 5.95,
      vsTree: 1.0,
      firstCallS: null,
      successes: 196,
      tone: "blue",
    },
    {
      planner: "Tree + shared work replay",
      precision: "FP32",
      medianMs: 115.01,
      p95Ms: 116.43,
      vsCompiled: 7.64,
      vsTree: 1.28,
      firstCallS: null,
      successes: 196,
      tone: "blue",
    },
    {
      planner: "Tree + shared work replay",
      precision: "Mixed BF16",
      medianMs: 56.79,
      p95Ms: 58.53,
      vsCompiled: 15.47,
      vsTree: 2.6,
      firstCallS: null,
      successes: 200,
      tone: "teal",
    },
  ],
};

export interface StartupPlanner {
  id: string;
  label: string;
  coldFirstCallS: number;
  warmCacheFirstCallS: number | null;
  warmMs: number;
  tone: "slate" | "blue" | "teal";
}

export const STARTUP_PLANNERS: StartupPlanner[] = [
  {
    id: "eager",
    label: "Eager baseline (FP32)",
    coldFirstCallS: 1.35,
    warmCacheFirstCallS: 1.35,
    warmMs: 911.82,
    tone: "slate",
  },
  {
    id: "compiled",
    label: "Compiled baseline (FP32)",
    coldFirstCallS: 87.97,
    warmCacheFirstCallS: null,
    warmMs: 877.76,
    tone: "slate",
  },
  {
    id: "tree",
    label: "Public search tree (FP32)",
    coldFirstCallS: 135.83,
    warmCacheFirstCallS: 33.0,
    warmMs: 149.69,
    tone: "blue",
  },
  {
    id: "fp32_replay",
    label: "FP32 replay",
    coldFirstCallS: 206.26,
    warmCacheFirstCallS: 74.9,
    warmMs: 115.32,
    tone: "blue",
  },
  {
    id: "bf16_replay",
    label: "BF16 replay",
    coldFirstCallS: 213.16,
    warmCacheFirstCallS: null,
    warmMs: 56.34,
    tone: "teal",
  },
];

export type RejectCategory =
  | "all"
  | "quality"
  | "slower"
  | "hardware"
  | "numerical";

export interface RejectedIdea {
  id: string;
  title: string;
  category: Exclude<RejectCategory, "all">;
  categoryLabel: string;
  measured: string;
  whyFailed: string;
}

export const REJECTED_IDEAS: RejectedIdea[] = [
  {
    id: "20-round BF16",
    title: "Cutting CEM from 30 rounds to 20 in BF16",
    category: "quality",
    categoryLabel: "Quality gate",
    measured: "48.9 ms (198/288 on L4 A, 193/288 on L4 E)",
    whyFailed:
      "Passed the -7.5 pp gate on the first L4, then dropped to 193/288 and failed on a second L4 with identical checkpoints and seeds. Seven episode outcomes flipped between the two cards. Testing only one machine would have shipped a broken planner.",
  },
  {
    id: "I11",
    title: "Narrower tree shape (late3: 30/30/30/60/300)",
    category: "quality",
    categoryLabel: "Quality gate",
    measured: "1.071x faster, 183/288 successes",
    whyFailed:
      "Delaying the first branch split cut depth-2 rows in half and gave a clean 7% speedup, but PushT success fell by 5.2 points with a 95% CI lower bound of -11.11 pp, below our -7.5 pp floor.",
  },
  {
    id: "FP16 & TF32",
    title: "Switching predictor math to FP16 or TF32",
    category: "quality",
    categoryLabel: "Quality gate",
    measured: "FP16: 65.5 ms (193 & 192/288); TF32: 93.9 ms (190/288)",
    whyFailed:
      "FP16 failed the quality margin on both L4 launches, and TF32 dropped to 190/288. Mixed BF16 kept the wider exponent range and passed (200/288) while running faster than both.",
  },
  {
    id: "I03 / I05 / I06",
    title: "Fused Triton FP32 MLP kernels and Triton autotune templates",
    category: "slower",
    categoryLabel: "Slower than cuBLAS",
    measured: "0.68x (all shapes), 0.84x (<=128 rows), 0.96x (autotune)",
    whyFailed:
      "MLPs were 35 to 40% of a round, so fusing GEMM + GELU in Triton looked promising on paper. On strict FP32 without tensor cores, cuBLASLt and hand-tuned CUDA beat Triton on every row count.",
  },
  {
    id: "I07 / I07b",
    title: "One persistent CUDA mega-kernel for depths 0 to 2",
    category: "slower",
    categoryLabel: "Slower than cuBLAS",
    measured: "0.88x initial, 0.91x best of 12 tuned variants",
    whyFailed:
      "Depths 0 to 2 are a chain of small kernels taking 33% of a round. Fusing them into a persistent kernel lost occupancy and register headroom, and our micro-benchmark (I58) later showed a grid barrier costs nearly as much as a kernel launch anyway.",
  },
  {
    id: "I13 / I53",
    title: "Overlapping action conditioning on a second CUDA stream",
    category: "hardware",
    categoryLabel: "L2 / power wall",
    measured: "0.99x",
    whyFailed:
      "Running the 120 us conditioning GEMM beside depth 0 did not hide latency because the NVIDIA L4 hits its 72 W power limit. Side-stream work stole clock headroom from depth 0.",
  },
  {
    id: "T26",
    title: "L2 discard hints to stop dead intermediates from writing back to DRAM",
    category: "hardware",
    categoryLabel: "L2 / power wall",
    measured: "0.95x to 0.99x",
    whyFailed:
      "Nsight showed 56% of DRAM traffic in batched mode was writes, mostly dead intermediate tensors. Marking those buffers discard/evict-first added overhead without lowering measured DRAM writes.",
  },
  {
    id: "Batch 16",
    title: "Claiming batch-16 throughput as a strict serving result",
    category: "numerical",
    categoryLabel: "Numerical drift",
    measured: "1,173.2 ms vs. 14,728.2 ms (max action diff 0.04176)",
    whyFailed:
      "Aggregate PushT success at batch 16 matched I45 (196/288), but roots 9 and 11 exceeded our 1e-5 per-root action tolerance on scene 12. We kept batch 8 as the strict serving claim, where all 8 roots stayed within 2.38e-6.",
  },
  {
    id: "I60",
    title: "Stacking two sub-0.5% micro-tweaks at the end of tuning",
    category: "numerical",
    categoryLabel: "False positive",
    measured: "1.005x on dev L4, then 0.995x and 0.999x on two fresh L4s",
    whyFailed:
      "What looked like a 0.5% win on the development box disappeared on clean machines. Fresh-instance confirmation caught the overfit before it entered the final config.",
  },
];

export const QUALITY_ROWS = [
  {
    policy: "Eager baseline (FP32)",
    precision: "FP32",
    rounds: 30,
    successes: 198,
    gainLoss: "Reference",
    diffPp: "0.00",
    ci: "Reference",
    pass: true,
  },
  {
    policy: "Cached flat + CUDA Graph",
    precision: "FP32",
    rounds: 30,
    successes: 198,
    gainLoss: "0 / 0",
    diffPp: "0.00",
    ci: "[0.00, 0.00]",
    pass: true,
  },
  {
    policy: "Final strict-FP32 tree (I45) & FP32 replay",
    precision: "FP32",
    rounds: 30,
    successes: 196,
    gainLoss: "28 / 30",
    diffPp: "-0.69",
    ci: "[-5.90, +4.17]",
    pass: true,
  },
  {
    policy: "BF16 replay (matched Dec 16)",
    precision: "Mixed BF16",
    rounds: 30,
    successes: 200,
    gainLoss: "32 / 30",
    diffPp: "+0.69",
    ci: "[-4.51, +5.56]",
    pass: true,
  },
  {
    policy: "Search tree, TF32",
    precision: "TF32",
    rounds: 30,
    successes: 190,
    gainLoss: "Failed gate",
    diffPp: "-2.78",
    ci: "Below -7.5 pp",
    pass: false,
  },
  {
    policy: "Search tree, FP16 (2 L4s)",
    precision: "FP16",
    rounds: 30,
    successes: 192,
    gainLoss: "193 & 192",
    diffPp: "-2.08",
    ci: "Below -7.5 pp",
    pass: false,
  },
  {
    policy: "BF16 search tree, 20 rounds (L4 E)",
    precision: "Mixed BF16",
    rounds: 20,
    successes: 193,
    gainLoss: "198 A / 193 E",
    diffPp: "-1.74",
    ci: "Failed on L4 E",
    pass: false,
  },
  {
    policy: "Narrower tree shape (late3, I11)",
    precision: "FP32",
    rounds: 30,
    successes: 183,
    gainLoss: "Failed gate",
    diffPp: "-5.21",
    ci: "Lower bound -11.11",
    pass: false,
  },
];

export const OTHER_HARDWARE_ROWS = [
  {
    device: "NVIDIA RTX 3060",
    precision: "FP32",
    beforeLabel: "Eager baseline",
    beforeMs: "1,687 ms",
    afterLabel: "Search tree + CUDA Graph",
    afterMs: "273 ms",
    speedup: "6.2x",
  },
  {
    device: "Apple M3 Pro (MPS)",
    precision: "FP32",
    beforeLabel: "Eager baseline",
    beforeMs: "1,608 ms",
    afterLabel: "Search tree",
    afterMs: "500 ms",
    speedup: "3.2x",
  },
  {
    device: "Intel Arc 140V (XPU)",
    precision: "BF16",
    beforeLabel: "BF16 tree, optimized",
    beforeMs: "2,422 ms",
    afterLabel: "Whole-call graph replay",
    afterMs: "474 ms",
    speedup: "5.1x",
  },
];
