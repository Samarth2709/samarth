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
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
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
  title: "TreeCEM: How We Cut World-Model Planning from 901 ms to 56 ms on One L4",
  description:
    "A step-by-step walkthrough of how we profiled LeWorldModel, replaced 300 flat rollouts with a search tree, wrote narrow FP32 CUDA kernels, and hit 15.6x in mixed BF16.",
  robots: { index: true, follow: true },
  openGraph: {
    title: "TreeCEM: How We Cut World-Model Planning from 901 ms to 56 ms on One L4",
    description:
      "Profiling, short attention, CUDA Graphs, shared-prefix search trees, custom FP32 kernels, L2 cache pinning, and selective BF16 for real-time PushT planning.",
    type: "article",
    url: "https://samarthkumbla.com/worldmodel",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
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
