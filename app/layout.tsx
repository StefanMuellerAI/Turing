import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "TURING // Beobachtungsterminal",
  description:
    "Ein Turing-Test als Spiel: Beobachte das Signal und entscheide – Mensch oder KI?",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
