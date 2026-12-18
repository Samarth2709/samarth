import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Newsreader } from "next/font/google";
import "./worldmodel/worldmodel.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-wm-sans",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["500", "600"],
  variable: "--font-wm-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-wm-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "TreeCEM: Cutting World-Model Planning From 901 ms to 56 ms on One L4",
  description:
    "How we profiled LeWorldModel on an NVIDIA L4, turned 300 flat CEM rollouts into a shared prefix tree, wrote narrow FP32 CUDA kernels, and caught speedups that silently broke robot control.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "TreeCEM: Cutting World-Model Planning From 901 ms to 56 ms on One L4",
    description:
      "Profiling, prefix-tree search, narrow CUDA kernels, L2 weight pinning, and mixed-precision trade-offs for LeWorldModel on PushT.",
    type: "article",
    url: "https://samarthkumbla.com/worldmodel",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#fafaf8",
};

export default function WorldModelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${newsreader.variable} ${jetbrainsMono.variable}`}
    >
      <body className="wm-body">{children}</body>
    </html>
  );
}
