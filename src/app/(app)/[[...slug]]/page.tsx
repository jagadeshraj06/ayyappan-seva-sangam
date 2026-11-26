/**
 * Catch-all so hard refresh / deep links under the app still resolve.
 * UI is rendered entirely by AppShell + client navigation (no RSC refetch on tabs).
 */
export default function AppCatchAllPage() {
  return null;
}
