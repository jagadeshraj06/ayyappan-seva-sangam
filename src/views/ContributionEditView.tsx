"use client";

import { useParams, AppLink } from "@/lib/client-nav";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { ContributionForm } from "@/components/contributions/ContributionForm";
import { useDataStore } from "@/lib/data-store";

export function ContributionEditView() {
  const params = useParams<{ id: string }>();
  const { getContribution } = useDataStore();
  const contribution = getContribution(params.id);

  if (!contribution) {
    return (
      <div className="space-y-2">
        <p className="font-medium">Contribution not found</p>
        <AppLink href="/contributions" className="text-sm text-accent hover:underline">Back to contributions</AppLink>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Edit Contribution"
        description={contribution.contributors.name}
      />
      <Card className="p-5 sm:p-6">
        <ContributionForm mode="edit" initial={contribution} />
      </Card>
    </div>
  );
}
