"use client";

import { useParams, AppLink } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { PurchaseForm } from "@/components/purchases/PurchaseForm";
import { useDataStore } from "@/lib/data-store";

export function PurchaseEditView() {
  const params = useParams<{ id: string }>();
  const { getPurchase } = useDataStore();
  const purchase = getPurchase(params.id);

  if (!purchase) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Purchase not found</p>
        <AppLink href="/purchases" className="text-sm text-accent hover:underline">Back to purchases</AppLink>
      </div>
    );
  }

  return (
    <div>
      <PageHeader title="Edit Purchase" description={purchase.item_name} />
      <Card className="p-5 sm:p-6">
        <PurchaseForm mode="edit" initial={purchase} />
      </Card>
    </div>
  );
}
