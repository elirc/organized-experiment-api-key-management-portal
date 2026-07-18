import { AppShell } from "@/components/layout/AppShell";
import { ApiKeyListScreen } from "@/components/api-keys/ApiKeyListScreen";

export default async function OrganizationKeysPage({
  params
}: {
  params: Promise<{ orgId: string }>;
}) {
  const { orgId } = await params;

  return (
    <AppShell organizationId={orgId} title="API Key Inventory">
      <ApiKeyListScreen organizationId={orgId} />
    </AppShell>
  );
}
