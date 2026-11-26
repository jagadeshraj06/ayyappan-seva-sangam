import { PageHeader } from "@/components/layout/PageHeader";
import { ContributionForm } from "@/components/contributions/ContributionForm";

export default function NewContributionPage() {
  return (
    <div>
      <PageHeader
        title="Add Contribution"
        description="Record money or goods received. Required fields are marked *"
      />
      <ContributionForm mode="create" />
    </div>
  );
}
