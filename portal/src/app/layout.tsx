import type { Metadata } from "next";
import {
  Fraunces,
  Inter,
  Patrick_Hand,
  Caveat,
  JetBrains_Mono,
  Bagel_Fat_One,
} from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Handwritten body — used for casual narration, captions, "Rayda is talking to you" feel
const patrickHand = Patrick_Hand({
  variable: "--font-hand",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

// Display script — used sparingly for flourishes ("Ahlan", squad eyebrow)
const caveat = Caveat({
  variable: "--font-script",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Monospace — for IDs, squad codes ("AMBER", "ID 045")
const jetBrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

// Ultra-chunky candy display — matches the "Girls CAMP" Figma wordmark.
const bagelFatOne = Bagel_Fat_One({
  variable: "--font-wordmark",
  subsets: ["latin"],
  weight: ["400"],
  display: "swap",
});

const CAMP_NAME = process.env.CAMP_NAME || "Girls Camp";

export const metadata: Metadata = {
  title: `${CAMP_NAME} Portal`,
  description: "Build your brand from idea to launch in 9 days.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="en"
      className={`${fraunces.variable} ${inter.variable} ${patrickHand.variable} ${caveat.variable} ${jetBrainsMono.variable} ${bagelFatOne.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col">
        {children}
      </body>
    </html>
  );
}
