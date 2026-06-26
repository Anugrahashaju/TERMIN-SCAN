import HostedLandingClient from "@/components/landing/HostedLandingClient";

export const metadata = {
  title: "Local discovery · TerminScan",
  description:
    "Hybrid vulnerability auditor: local TCP sweep, banners, and NVD-aware findings for systems you own.",
};

export default function Home() {
  return <HostedLandingClient />;
}
