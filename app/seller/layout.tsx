import type { Metadata } from "next";
import { Fraunces, IBM_Plex_Sans } from "next/font/google";
import "./seller.css";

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
  title: "ChinaSupply Partner Catalog",
  description:
    "Approved partner product catalog for Etsy sellers — request quotes and download listing assets.",
};

export default function SellerLayout({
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
