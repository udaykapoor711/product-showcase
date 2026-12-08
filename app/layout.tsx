import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";

const sans = Geist({
  variable: "--font-sans-raw",
  subsets: ["latin"],
});

const serif = Instrument_Serif({
  variable: "--font-serif-raw",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Lumière High-Frequency Wand — Raffiné",
  description:
    "A quiet violet current for skin that looks clearer, smoother and rested. The Lumière high-frequency wand with five argon-glass electrodes.",
};

export const viewport: Viewport = {
  themeColor: "#0e0b0b",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} antialiased`} data-theme="dark">
      <body>{children}</body>
    </html>
  );
}
