import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import "../seller/seller.css";

const sans = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-seller-sans",
});

const display = Fraunces({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-seller-display",
});

export const metadata: Metadata = {
  title: "ChinaSupply Partner Portal",
  description: "Authorized partner catalog — server-authenticated access",
};

export default function PartnerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className={`seller-root ${sans.variable} ${display.variable}`}>
      {children}
    </div>
  );
}
