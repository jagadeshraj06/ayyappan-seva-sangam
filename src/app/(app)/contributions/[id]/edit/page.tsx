import { connection } from "next/server";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/layout/PageHeader";
import { ContributionForm } from "@/components/contributions/ContributionForm";
import { getContributionById } from "@/lib/queries";

type Params = Promise<{ id: string }>;

export default async function EditContributionPage({
  params,
}: {
  params: Params;
}) {
  await connection();
  const { id } = await params;
  const contribution = await getContributionById(id);
  if (!contribution) notFound();

  return (
    <div>
      <PageHeader
        title="Edit Contribution"
        description={`Updating record for ${contribution.contributors.name}`}
      />
      <ContributionForm mode="edit" initial={contribution} />
    </div>
  );
}
