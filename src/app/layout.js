import localFont from "next/font/local";
import "./globals.css";
import PersistentHomeLink from "@/components/navigation/PersistentHomeLink";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata = {
  title: {
    default: "TerminScan",
    template: "%s · TerminScan",
  },
  description:
    "Hybrid network vulnerability auditor for personal system hardening.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <PersistentHomeLink />
        {children}
      </body>
    </html>
  );
}
