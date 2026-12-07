import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SessionCookieManager } from "@/modules/auth/cookies";
import { ContextResolver } from "@/modules/auth/context-resolver";
import { Action, AuthorizationService } from "@/shared/authorization/policy";
import { ResourceDiscoveryService } from "@/modules/integrations/resource-discovery-service";
import { ResourceMappingService } from "@/modules/integrations/resource-mapping-service";
import { prisma } from "@/shared/database/client";
import { TenantContextService } from "@/shared/database/tenant-context";
import {
  AppError,
  ErrorCode,
  handleRouteError,
  createResourceNotFoundError,
  createValidationError,
} from "@/shared/errors";
import { GoogleApiClient } from "@/modules/integrations/google/google-api-client";
import { GoogleOAuthService } from "@/modules/integrations/google/google-oauth-service";
import { logger } from "@/shared/observability/logger";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ tenantSlug: string }> },
) {
  try {
    const { tenantSlug } = await params;
    const cookieStore = await cookies();
    const token = SessionCookieManager.getSessionToken(cookieStore);

    const { tenant, authorizedContext } =
      await ContextResolver.resolveTenantContext(token, tenantSlug);

    if (!tenant || !authorizedContext) {
      return NextResponse.json(
        { error: "Tenant context not found" },
        { status: 404 },
      );
    }

    AuthorizationService.assertCan(authorizedContext, Action.TENANT_VIEW);

    const data = await TenantContextService.withTenantContext(
      prisma,
      tenant.id,
      async (tx) => {
        const accounts = await tx.externalAccount.findMany({
          where: { tenantId: tenant.id },
          include: {
            resources: {
              where: { tenantId: tenant.id },
            include: {
              internalMappings: {
                where: { tenantId: tenant.id },
              },
              connectionAccess: {
                where: { tenantId: tenant.id },
              },
            },
            },
          },
        });

        return accounts;
      },
    );

    return NextResponse.json({ success: true, data });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ tenantSlug: string }> },
) {
  try {
    const { tenantSlug } = await params;
    const cookieStore = await cookies();
    const token = SessionCookieManager.getSessionToken(cookieStore);

    const { tenant, authorizedContext } =
      await ContextResolver.resolveTenantContext(token, tenantSlug);

    if (!tenant || !authorizedContext) {
      return NextResponse.json(
        { error: "Tenant context not found" },
        { status: 404 },
      );
    }

    AuthorizationService.assertCan(authorizedContext, Action.INTEGRATION_MAP);

    const body = await request.json().catch(() => ({}));
    const connectionId = body.connectionId as string | undefined;

    // Resolve connection
    const connection = await TenantContextService.withTenantContext(
      prisma,
      tenant.id,
      async (tx) => {
        return connectionId
          ? tx.integrationConnection.findUnique({
              where: {
                uq_connection_tenant_id: {
                  tenantId: tenant.id,
                  id: connectionId,
                },
              },
            })
          : tx.integrationConnection.findFirst({
              where: { tenantId: tenant.id, status: "ACTIVE" },
            });
      },
    );

    if (!connection) {
      const expiredConn = await TenantContextService.withTenantContext(
        prisma,
        tenant.id,
        async (tx) =>
          tx.integrationConnection.findFirst({
            where: { tenantId: tenant.id, status: "EXPIRED" },
            orderBy: { updatedAt: "desc" },
          }),
      );
      if (expiredConn) {
        throw new AppError({
          code: ErrorCode.GOOGLE_AUTH_REVOKED,
          message:
            "Your Google authorization has expired or been revoked. Please reconnect your Google account.",
          statusCode: 401,
          isOperational: true,
          details: {
            connectionId: expiredConn.id,
            requiresReauth: true,
          },
        });
      }
      throw createResourceNotFoundError(
        "IntegrationConnection",
        connectionId || "active",
      );
    }

    // Support manual website URL registration for Google Search Console
    if (body.action === "ADD_MANUAL_PROPERTY" || body.siteUrl) {
      const rawUrl = String(body.siteUrl || "").trim();
      if (!rawUrl) {
        throw createValidationError("Website URL is required.");
      }

      let normalizedUrl = rawUrl;
      if (
        !normalizedUrl.startsWith("sc-domain:") &&
        !normalizedUrl.startsWith("http://") &&
        !normalizedUrl.startsWith("https://")
      ) {
        normalizedUrl = `https://${normalizedUrl}`;
      }
      if (
        normalizedUrl.startsWith("http://") ||
        normalizedUrl.startsWith("https://")
      ) {
        try {
          const parsed = new URL(normalizedUrl);
          normalizedUrl = parsed.href;
        } catch {
          throw createValidationError("Invalid website URL format.");
        }
      }

      let isVerified = false;

      if (connection && connection.encryptedRefreshToken) {
        try {
          const accessToken = await GoogleOAuthService.refreshAccessToken(
            connection.encryptedRefreshToken,
            tenant.id,
            connection.id
          );

          const gscSites = await GoogleApiClient.discoverGscResources(
            accessToken
          );

          let hostname = "";
          if (normalizedUrl.startsWith("sc-domain:")) {
            hostname = normalizedUrl.replace("sc-domain:", "");
          } else {
            hostname = new URL(normalizedUrl).hostname;
          }

          // Strip 'www.' for a more robust match if it's a domain
          const baseHostname = hostname.replace(/^www\./, "");

          const isVerifiedMatch = gscSites.some((s) => {
            const resId = s.externalResourceId.toLowerCase();
            return (
              resId === normalizedUrl.toLowerCase() ||
              resId.includes(hostname.toLowerCase()) ||
              resId.includes(baseHostname.toLowerCase())
            );
          });
          
          isVerified = isVerifiedMatch;
          logger.debug({
            normalizedUrl,
            hostname,
            baseHostname,
            gscSitesFound: gscSites.map((s) => s.externalResourceId),
            isVerifiedMatch,
          }, 'GSC resource verification evaluated');
        } catch (error: unknown) {
          logger.warn({ error: (error as Error).message }, 'GSC manual verification check failed');
          isVerified = false;
        }
      }

      const brandId = body.brandId as string | undefined;

      const resource = await TenantContextService.withTenantContext(
        prisma,
        tenant.id,
        async (tx) => {
          // Upsert GSC external account
          const gscAccount = await tx.externalAccount.upsert({
            where: {
              uq_external_account_provider_id: {
                tenantId: tenant.id,
                provider: "GOOGLE_SEARCH_CONSOLE",
                externalAccountId: "gsc_account_default",
              },
            },
            create: {
              tenantId: tenant.id,
              connectionId: connection.id,
              provider: "GOOGLE_SEARCH_CONSOLE",
              externalAccountId: "gsc_account_default",
              accountName: "Google Search Console",
            },
            update: {
              connectionId: connection.id,
            },
          });

          // Upsert ExternalResource
          const extRes = await tx.externalResource.upsert({
            where: {
              uq_external_resource_provider_id: {
                tenantId: tenant.id,
                provider: "GOOGLE_SEARCH_CONSOLE",
                externalResourceId: normalizedUrl,
              },
            },
            create: {
              tenantId: tenant.id,
              accountId: gscAccount.id,
              provider: "GOOGLE_SEARCH_CONSOLE",
              externalResourceId: normalizedUrl,
              resourceType: "PROPERTY",
              resourceName: normalizedUrl,
            },
            update: {
              accountId: gscAccount.id,
              resourceName: normalizedUrl,
            },
          });

          // Grant access
          await tx.connectionResourceAccess.upsert({
            where: {
              uq_connection_resource_access: {
                tenantId: tenant.id,
                connectionId: connection.id,
                resourceId: extRes.id,
              },
            },
            create: {
              tenantId: tenant.id,
              connectionId: connection.id,
              resourceId: extRes.id,
              canAccess: isVerified,
              lastVerifiedAt: new Date(),
            },
            update: {
              canAccess: isVerified,
              lastVerifiedAt: new Date(),
            },
          });

          return extRes;
        },
      );

      // If brandId is provided, map it to the brand immediately
      let mappingResult = null;
      if (brandId) {
        mappingResult = await ResourceMappingService.mapGscProperty(
          tenant.id,
          brandId,
          resource.id,
          authorizedContext,
        );
      }

      // Query refreshed mapping state to return updated resources to frontend
      const mappingState = await ResourceMappingService.listTenantMappingState(
        tenant.id,
        authorizedContext,
      );

      const mappedResIds = new Set(mappingState.internalMappings.map((m) => m.resourceId));
      const seen = new Map<string, (typeof mappingState.externalResources)[0]>();
      for (const r of mappingState.externalResources) {
        const key = `${r.provider}::${r.externalResourceId.toLowerCase().replace(/\/$/, '')}`;
        if (!seen.has(key)) {
          seen.set(key, r);
        } else if (mappedResIds.has(r.id) && !mappedResIds.has(seen.get(key)!.id)) {
          seen.set(key, r);
        }
      }
      const deduplicatedResources = Array.from(seen.values());

      return NextResponse.json({
        success: true,
        data: {
          resource,
          mapping: mappingResult,
          externalResources: deduplicatedResources.map((r) => ({
            id: r.id,
            provider: r.provider,
            externalResourceId: r.externalResourceId,
            resourceType: r.resourceType as 'LOCATION' | 'PROPERTY',
            resourceName: r.resourceName,
            accountName: r.account?.accountName || 'Google Account',
          })),
          internalMappings: mappingState.internalMappings.map((m) => ({
            id: m.id,
            resourceId: m.resourceId,
            internalType: m.internalType as 'LOCATION' | 'BRAND' | 'WEBSURFACE',
            internalId: m.internalId,
            brandId: m.brandId,
            resourceName: m.resource.resourceName,
            externalResourceId: m.resource.externalResourceId,
            provider: m.resource.provider,
          })),
        },
      });
    }

    const result = await ResourceDiscoveryService.discoverAndSyncResources(
      tenant.id,
      connection.id,
    );

    // Fetch refreshed tenant resources and mappings to return directly
    const mappingState = await ResourceMappingService.listTenantMappingState(
      tenant.id,
      authorizedContext,
    );

    const mappedResIds = new Set(mappingState.internalMappings.map((m) => m.resourceId));
    const seen = new Map<string, (typeof mappingState.externalResources)[0]>();
    for (const r of mappingState.externalResources) {
      const key = `${r.provider}::${r.externalResourceId.toLowerCase().replace(/\/$/, '')}`;
      if (!seen.has(key)) {
        seen.set(key, r);
      } else if (mappedResIds.has(r.id) && !mappedResIds.has(seen.get(key)!.id)) {
        seen.set(key, r);
      }
    }
    const deduplicatedResources = Array.from(seen.values());

    return NextResponse.json({
      success: true,
      data: {
        summary: result,
        externalResources: deduplicatedResources.map((r) => ({
          id: r.id,
          provider: r.provider,
          externalResourceId: r.externalResourceId,
          resourceType: r.resourceType as 'LOCATION' | 'PROPERTY',
          resourceName: r.resourceName,
          accountName: r.account?.accountName || 'Google Account',
        })),
        internalMappings: mappingState.internalMappings.map((m) => ({
          id: m.id,
          resourceId: m.resourceId,
          internalType: m.internalType as 'LOCATION' | 'BRAND' | 'WEBSURFACE',
          internalId: m.internalId,
          brandId: m.brandId,
          resourceName: m.resource.resourceName,
          externalResourceId: m.resource.externalResourceId,
          provider: m.resource.provider,
        })),
      },
    });
  } catch (error) {
    return handleRouteError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ tenantSlug: string }> }
) {
  try {
    const { tenantSlug } = await params;
    const cookieStore = await cookies();
    const token = SessionCookieManager.getSessionToken(cookieStore);

    const { tenant, authorizedContext } = await ContextResolver.resolveTenantContext(
      token,
      tenantSlug
    );

    if (!tenant || !authorizedContext) {
      return NextResponse.json({ error: "Tenant context not found" }, { status: 404 });
    }

    AuthorizationService.assertCan(authorizedContext, Action.INTEGRATION_MAP);

    const searchParams = request.nextUrl.searchParams;
    const resourceId = searchParams.get("resourceId");

    if (!resourceId) {
      throw createValidationError("Missing resourceId query parameter");
    }

    await TenantContextService.withTenantContext(prisma, tenant.id, async (tx) => {
      const extRes = await tx.externalResource.findUnique({
        where: { id: resourceId },
        include: { internalMappings: true }
      });

      if (!extRes || extRes.tenantId !== tenant.id) {
        throw createResourceNotFoundError("ExternalResource", resourceId);
      }

      // Cascade delete internal mappings and connection access
      if (extRes.internalMappings.length > 0) {
        await tx.internalResourceMapping.deleteMany({
          where: { resourceId },
        });
      }

      await tx.connectionResourceAccess.deleteMany({
        where: { resourceId },
      });

      await tx.externalResource.delete({
        where: { id: resourceId },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleRouteError(error);
  }
}
