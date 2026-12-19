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
      "One attention kernel uses 60% of GPU time. Each CEM round calculates attention again on the same early steps for all 300 plans.",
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
    label: "Search tree (FP32)",
    gpuMs: 132.7,
    kernels: 5480,
    avgUs: 7.6,
    idlePct: 2.3,
    summary:
      "The search tree removes repeated early steps and cuts GPU time by 6.4x. The remaining work runs as 5,480 short kernels that average 7.6 us.",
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
        name: "Memory copies and fills inside trace",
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
      "Fused attention, merged projections, and custom narrow kernels cut kernel count by 32% from the first tree. Matrix multiplies use 87% of summed kernel time.",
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
  targetOpt: string;
}

export const TREE_DEPTHS: TreeDepthInfo[] = [
  {
    depth: 0,
    flatNodes: 300,
    treeNodes: 30,
    contextLen: "1 token (initial image)",
    windowNote:
      "Every branch starts from the same encoded image. With one key in the context, self-attention always outputs V directly.",
    targetOpt:
      "Skips the Q projection and attention math with bit-identical output, and pins 27 MiB of depth-0 weights in L2 cache.",
  },
  {
    depth: 1,
    flatNodes: 300,
    treeNodes: 30,
    contextLen: "2 tokens (cached K and V)",
    windowNote:
      "Each of the 30 branches advances by one step. The planner reuses keys and values from depth 0.",
    targetOpt:
      "Custom 30-row FP32 CUDA kernels with fused exact GELU and cp.async stages avoid cuBLAS's ~7 us floor.",
  },
  {
    depth: 2,
    flatNodes: 300,
    treeNodes: 60,
    contextLen: "3 tokens (full window)",
    windowNote:
      "Each branch splits into 2 children for 60 total nodes. The three-frame window fills up, and the planner reads K and V in place.",
    targetOpt:
      "A short Triton attention kernel reads split K and V buffers directly in place, removing copy kernels.",
  },
  {
    depth: 3,
    flatNodes: 300,
    treeNodes: 60,
    contextLen: "3 tokens (window shifts)",
    windowNote:
      "The three-frame window shifts forward by one slot. Token positions change, so cached K and V no longer apply directly.",
    targetOpt:
      "Custom FP32 CUDA kernels handle up to 192 rows cleanly; batched mode keeps depth 3 ungrouped.",
  },
  {
    depth: 4,
    flatNodes: 300,
    treeNodes: 300,
    contextLen: "3 tokens (2 parent slots + 1 child slot)",
    windowNote:
      "Each of the 60 nodes at depth 3 splits into 5 leaves to score 300 plans. The 60 parents supply 120 window rows and the leaves supply 300 rows.",
    targetOpt:
      "Merges the 120 parent rows and 300 child rows into one 420-row GEMM; batched serving splits depth 4 into pairs to fit L2.",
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
    note: "torch.compile FP32",
  },
  {
    label: "Cached flat + CUDA Graph",
    stage: "Same search",
    ms: 354.1,
    p95Ms: 362.5,
    speedupVsBaseline: 2.54,
    tone: "slate",
    note: "2.54x, identical 198/288 results",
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
    label: "+ Shared action conditioning",
    stage: "Graph merge",
    ms: 135.7,
    p95Ms: 137.4,
    speedupVsBaseline: 6.64,
    tone: "blue",
    note: "1.13x step gain",
  },
  {
    label: "+ Graphed image encoder",
    stage: "Graph merge",
    ms: 127.6,
    p95Ms: 129.2,
    speedupVsBaseline: 7.06,
    tone: "blue",
    note: "1.06x step gain",
  },
  {
    label: "+ Merged depth-4 projections",
    stage: "Graph merge",
    ms: 118.0,
    p95Ms: 119.1,
    speedupVsBaseline: 7.64,
    tone: "blue",
    note: "1.08x step gain",
  },
  {
    label: "+ Custom kernels & Triton attention",
    stage: "Kernels",
    ms: 97.8,
    p95Ms: 100.2,
    speedupVsBaseline: 9.21,
    tone: "blue",
    note: "1.21x step gain",
  },
  {
    label: "+ 27 MiB L2 weight pin (final)",
    stage: "Final FP32",
    ms: 93.1,
    p95Ms: 100.0,
    speedupVsBaseline: 9.68,
    tone: "blue",
    note: "9.7x over baseline",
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
    title: "Reduce CEM from 30 rounds to 20 in BF16",
    category: "quality",
    categoryLabel: "Quality",
    measured: "48.9 ms (193/288 on second L4)",
    whyFailed:
      "Passed on one L4 card (198/288) but dropped to 193/288 on a second card with the same weights and seeds.",
  },
  {
    id: "Narrower tree",
    title: "Delay branch split (30/30/30/60/300)",
    category: "quality",
    categoryLabel: "Quality",
    measured: "1.07x faster, 183/288 solved",
    whyFailed:
      "Splitting later cut depth-2 work in half and ran 7% faster, but PushT success dropped by 5.2 percentage points.",
  },
  {
    id: "FP16 & TF32",
    title: "Run predictor math in FP16 or TF32",
    category: "quality",
    categoryLabel: "Quality",
    measured: "FP16: 65.5 ms (192/288); TF32: 93.9 ms (190/288)",
    whyFailed:
      "Both lost too many PushT episodes. Mixed BF16 kept FP32's wider exponent range, solved 200/288, and ran faster.",
  },
  {
    id: "Triton MLP",
    title: "Fused Triton MLP kernels and autotune templates",
    category: "slower",
    categoryLabel: "Slower",
    measured: "0.68x to 0.96x of cuBLAS",
    whyFailed:
      "In FP32 without Tensor Cores, cuBLASLt and custom CUDA kernels beat Triton on every matrix size.",
  },
  {
    id: "Persistent kernel",
    title: "One persistent CUDA kernel for depths 0 to 2",
    category: "slower",
    categoryLabel: "Slower",
    measured: "0.88x to 0.91x (12 variants)",
    whyFailed:
      "One fused kernel lowered occupancy, and grid barriers cost nearly as much as separate kernel launches.",
  },
  {
    id: "Second stream",
    title: "Run action conditioning on a second CUDA stream",
    category: "hardware",
    categoryLabel: "L2 / power",
    measured: "0.99x",
    whyFailed:
      "The L4 was already at its 72 W power limit. Extra parallel work reduced boost clocks for depth 0 instead of hiding latency.",
  },
  {
    id: "L2 discard",
    title: "L2 discard hints for dead intermediate tensors",
    category: "hardware",
    categoryLabel: "L2 / power",
    measured: "0.95x to 0.99x",
    whyFailed:
      "Discard hints added runtime overhead without reducing measured DRAM writes in batched mode.",
  },
  {
    id: "Batch 16",
    title: "Use batch 16 as the headline serving setup",
    category: "numerical",
    categoryLabel: "Drift",
    measured: "1,173 ms batch time (0.042 max action drift)",
    whyFailed:
      "Two batch slots drifted numerically from the single-call plan. Batch 8 stayed tight across all 8 slots.",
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
    policy: "Final FP32 tree & FP32 replay",
    precision: "FP32",
    rounds: 30,
    successes: 196,
    gainLoss: "28 / 30",
    diffPp: "-0.69",
    ci: "[-5.90, +4.17]",
    pass: true,
  },
  {
    policy: "Mixed BF16 replay",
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
    gainLoss: "Failed",
    diffPp: "-2.78",
    ci: "Below limit",
    pass: false,
  },
  {
    policy: "Search tree, FP16",
    precision: "FP16",
    rounds: 30,
    successes: 192,
    gainLoss: "Failed",
    diffPp: "-2.08",
    ci: "Below limit",
    pass: false,
  },
  {
    policy: "BF16 search tree, 20 rounds",
    precision: "Mixed BF16",
    rounds: 20,
    successes: 193,
    gainLoss: "Failed",
    diffPp: "-1.74",
    ci: "Unstable",
    pass: false,
  },
  {
    policy: "Narrower tree shape",
    precision: "FP32",
    rounds: 30,
    successes: 183,
    gainLoss: "Failed",
    diffPp: "-5.21",
    ci: "Below limit",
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
