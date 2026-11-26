import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { PurchaseForm } from "@/components/purchases/PurchaseForm";

export default function NewPurchasePage() {
  return (
    <div>
      <PageHeader
        title="Add Purchase"
        description="Record an item or service bought for the Sangam"
      />
      <Card className="p-5 sm:p-6">
        <PurchaseForm mode="create" />
      </Card>
    </div>
  );
}
