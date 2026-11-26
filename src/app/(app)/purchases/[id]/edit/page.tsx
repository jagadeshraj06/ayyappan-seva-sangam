import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { PurchaseForm } from "@/components/purchases/PurchaseForm";
import { getPurchaseById } from "@/lib/purchases";

type Params = Promise<{ id: string }>;

export default async function EditPurchasePage({
  params,
}: {
  params: Params;
}) {
  await connection();
  const { id } = await params;
  const purchase = await getPurchaseById(id);
  if (!purchase) notFound();

  return (
    <div>
      <PageHeader
        title="Edit Purchase"
        description={purchase.item_name}
      />
      <Card className="p-5 sm:p-6">
        <PurchaseForm mode="edit" initial={purchase} />
      </Card>
    </div>
  );
}
