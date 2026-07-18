import type { ApiScope, ApiKeyStatus, OrganizationRole, PlatformRole } from "@prisma/client";

export type ApiErrorPayload = {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = {
  data: T;
};

export type SessionView = {
  actor: {
    userId: string;
    email: string;
    name: string;
    platformRole: PlatformRole;
    activeOrganizationId: string;
  };
  organizations: Array<{
    id: string;
    slug: string;
    name: string;
    role: OrganizationRole;
  }>;
};

export type ApiKeyListItem = {
  id: string;
  name: string;
  description: string | null;
  prefix: string;
  status: ApiKeyStatus;
  scopes: ApiScope[];
  requestsPerWindow: number;
  windowSeconds: number;
  createdAt: string | Date;
  updatedAt: string | Date;
  lastUsedAt: string | Date | null;
  lastRotatedAt: string | Date;
  createdBy: {
    id: string;
    name: string;
    email: string;
  };
};

export type ApiKeyDetail = ApiKeyListItem & {
  expiresAt: string | Date | null;
  recentRotations: Array<{
    id: string;
    createdAt: string | Date;
    reason: string | null;
    previousPrefix: string;
    rotatedBy: {
      id: string;
      name: string;
      email: string;
    };
  }>;
};

export type CreatedApiKeyResponse = {
  apiKey: {
    id: string;
    name: string;
    prefix: string;
    status: ApiKeyStatus;
    scopes: ApiScope[];
    requestsPerWindow: number;
    windowSeconds: number;
  };
  secret: {
    plaintext: string;
    preview: string;
  };
};

export type RotateApiKeyResponse = {
  apiKey: {
    id: string;
    name: string;
    prefix: string;
    status: ApiKeyStatus;
    lastRotatedAt: string | Date;
  };
  secret: {
    plaintext: string;
    preview: string;
  };
};

export type AuditLogItem = {
  id: string;
  action: string;
  summary: string;
  targetType: string;
  targetId: string;
  occurredAt: string | Date;
  actor: {
    id: string;
    email: string;
    name: string;
  } | null;
  apiKey: {
    id: string;
    name: string;
    prefix: string;
  } | null;
};
