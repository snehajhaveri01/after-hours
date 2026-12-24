import type { Metadata } from "next";
import { Syne, Syne_Mono } from "next/font/google";
import "./globals.css";

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
});

const syneMono = Syne_Mono({
  variable: "--font-syne-mono",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: "after hours",
  description: "A video journal for me",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${syne.variable} ${syneMono.variable}`}>
      <body>{children}</body>
    </html>
  )
}