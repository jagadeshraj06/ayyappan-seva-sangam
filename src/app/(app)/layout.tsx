import { AppShell } from "@/components/layout/AppShell";

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Catch-all page is a no-op; AppShell owns all screens via client navigation.
  void children;
  return <AppShell />;
}
