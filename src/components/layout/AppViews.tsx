"use client";

import { matchRoute, useClientNav } from "@/lib/client-nav";
import { DashboardView } from "@/views/DashboardView";
import { ContributionsView } from "@/views/ContributionsView";
import { ContributionNewView } from "@/views/ContributionNewView";
import { ContributionDetailView } from "@/views/ContributionDetailView";
import { ContributionEditView } from "@/views/ContributionEditView";
import { ContributorsView } from "@/views/ContributorsView";
import { ContributorDetailView } from "@/views/ContributorDetailView";
import { PurchasesView } from "@/views/PurchasesView";
import { PurchaseNewView } from "@/views/PurchaseNewView";
import { PurchaseDetailView } from "@/views/PurchaseDetailView";
import { PurchaseEditView } from "@/views/PurchaseEditView";
import { ReportsView } from "@/views/ReportsView";
import { GoodsTrackingView } from "@/views/GoodsTrackingView";
import { AppLink } from "@/lib/client-nav";

export function AppViews() {
  const { pathname } = useClientNav();
  const route = matchRoute(pathname);

  switch (route) {
    case "dashboard":
      return <DashboardView />;
    case "contributions":
      return <ContributionsView />;
    case "contribution-new":
      return <ContributionNewView />;
    case "contribution-detail":
      return <ContributionDetailView />;
    case "contribution-edit":
      return <ContributionEditView />;
    case "contributors":
      return <ContributorsView />;
    case "contributor-detail":
      return <ContributorDetailView />;
    case "purchases":
      return <PurchasesView />;
    case "purchase-new":
      return <PurchaseNewView />;
    case "purchase-detail":
      return <PurchaseDetailView />;
    case "purchase-edit":
      return <PurchaseEditView />;
    case "reports":
      return <ReportsView />;
    case "goods-tracking":
      return <GoodsTrackingView />;
    default:
      return (
        <div className="space-y-3">
          <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold">
            Page not found
          </h1>
          <p className="text-sm text-muted">No screen matches this URL.</p>
          <AppLink href="/" className="text-sm font-medium text-accent hover:underline">
            Back to dashboard
          </AppLink>
        </div>
      );
  }
}
