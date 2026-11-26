"use client";

import { useParams, notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { PurchaseForm } from "@/components/purchases/PurchaseForm";
import { useDataStore } from "@/lib/data-store";

export default function EditPurchasePage() {
  const params = useParams<{ id: string }>();
  const { getPurchase } = useDataStore();
  const purchase = getPurchase(params.id);

  if (!purchase) notFound();

  return (
    <div>
      <PageHeader title="Edit Purchase" description={purchase.item_name} />
      <Card className="p-5 sm:p-6">
        <PurchaseForm mode="edit" initial={purchase} />
      </Card>
    </div>
  );
}
