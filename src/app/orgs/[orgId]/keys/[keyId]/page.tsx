import { AppShell } from "@/components/layout/AppShell";
import { KeyDetailScreen } from "@/components/api-keys/KeyDetailScreen";

export default async function ApiKeyDetailPage({
  params
}: {
  params: Promise<{ orgId: string; keyId: string }>;
}) {
  const { orgId, keyId } = await params;

  return (
    <AppShell organizationId={orgId} title="API Key Detail">
      <KeyDetailScreen keyId={keyId} organizationId={orgId} />
    </AppShell>
  );
}
