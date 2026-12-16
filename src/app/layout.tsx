import type { Metadata, Viewport } from "next";
import { Lilita_One, Nunito } from "next/font/google";
import AlpineBackdrop from "@/components/AlpineBackdrop";
import "./globals.css";
import { GameProvider } from "@/lib/store";

const display = Lilita_One({ variable: "--nf-display", weight: "400", subsets: ["latin"] });
const body = Nunito({ variable: "--nf-body", weight: ["500", "600", "700", "800", "900"], subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Clash of Companies — Build Smarter. Grow Greener. Win Bigger.",
  description: "Every business is a sustainability business. ISEP gets you ready for yours. A sustainable business game — a student campaign concept for ISEP.",
};

export const viewport: Viewport = { themeColor: "#0e1a2b" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable} [--nf-groovy:var(--nf-display)] h-full antialiased`}>
      <body className="min-h-full bg-midnight text-cream isolate font-body grain">
        <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true">
          <AlpineBackdrop variant="dusk" className="h-full w-full" />
          <div className="absolute inset-0 bg-gradient-to-b from-midnight/30 via-midnight/50 to-midnight/85" />
        </div>
        <GameProvider>{children}</GameProvider>
      </body>
    </html>
  );
}
