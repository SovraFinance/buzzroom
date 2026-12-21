import type { Metadata } from "next";
import { Space_Grotesk, Plus_Jakarta_Sans, Archivo_Black } from "next/font/google";
import { ThemeProvider } from "@/components/public/theme-provider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "BUZZROOM — The Internet Has A Lot To Say.", template: "%s · BUZZROOM" },
  description:
    "BUZZROOM is a next-generation digital culture and entertainment magazine: trending news, internet culture, music, movies, quizzes and the lifestyle that moves the feed.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? process.env.AUTH_URL ?? "http://localhost:3000"),
  openGraph: {
    type: "website",
    siteName: "BUZZROOM",
    title: "BUZZROOM — The Internet Has A Lot To Say.",
  },
  twitter: { card: "summary_large_image", site: "@buzzroom" },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${jakarta.variable} ${archivoBlack.variable} font-body bg-bg text-fg`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
