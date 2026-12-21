import type { Metadata } from "next";
import { Space_Grotesk, Inter, Archivo_Black } from "next/font/google";
import { ThemeProvider } from "@/components/public/theme-provider";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const archivoBlack = Archivo_Black({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-archivo-black",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: "BUZZROOM — Stories That Move The Internet.", template: "%s · BUZZROOM" },
  description:
    "BUZZROOM is a next-generation digital magazine covering internet culture, tech, business, entertainment and lifestyle.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? process.env.AUTH_URL ?? "http://localhost:3000"),
  openGraph: {
    type: "website",
    siteName: "BUZZROOM",
    title: "BUZZROOM — Stories That Move The Internet.",
  },
  twitter: { card: "summary_large_image", site: "@buzzroom" },
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${spaceGrotesk.variable} ${inter.variable} ${archivoBlack.variable} font-body bg-bg text-fg`}
      >
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
