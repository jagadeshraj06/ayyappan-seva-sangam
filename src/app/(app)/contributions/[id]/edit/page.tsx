"use client";

import { useParams, notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card } from "@/components/ui/Card";
import { ContributionForm } from "@/components/contributions/ContributionForm";
import { useDataStore } from "@/lib/data-store";

export default function EditContributionPage() {
  const params = useParams<{ id: string }>();
  const { getContribution } = useDataStore();
  const contribution = getContribution(params.id);

  if (!contribution) notFound();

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
