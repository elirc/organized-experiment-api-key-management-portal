import { AppShell } from "@/components/layout/AppShell";
import { ApiKeyListScreen } from "@/components/api-keys/ApiKeyListScreen";

export default async function OrganizationOverviewPage({
  params
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <AppShell organizationId={orgId} title="Organization Overview">
      <ApiKeyListScreen organizationId={orgId} />
    </AppShell>
  );
}
