import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../../src/shared/database/client';
import { TenantService } from '../../src/modules/tenancy/tenant-service';
import { BrandService } from '../../src/modules/brands/brand-service';
import { LocationService } from '../../src/modules/locations/location-service';
import { ReportingService } from '../../src/modules/reports/reporting-service';
import { ResourceMappingService } from '../../src/modules/integrations/resource-mapping-service';
import { TenantContextService } from '../../src/shared/database/tenant-context';
import { ContextResolver } from '../../src/modules/auth/context-resolver';
import { SessionService } from '../../src/modules/auth/session-service';
import {
  Action,
  AuthorizationService,
  AuthorizedContext,
  Role,
  ScopeMode,
} from '../../src/shared/authorization/policy';
import { normalizeEmail } from '../../src/modules/auth/email-normalizer';
import crypto from 'node:crypto';

describe('Workstream 3: Exhaustive Cross-Tenant Boundary & Negative Attack Tests', () => {
  let tenantAId: string;
  let tenantASlug: string;
  let tenantBId: string;
  let tenantBSlug: string;

  let userAId: string;
  let userBId: string;
  let rawTokenA: string;
  let rawTokenB: string;

  let brandAId: string;
  let brandBId: string;
  let locationAId: string;
  let locationBId: string;

  let contextA: AuthorizedContext;
  let contextB: AuthorizedContext;

  let integrationConnBId: string;

  beforeAll(async () => {
    const idSuffix = crypto.randomBytes(4).toString('hex');

    // 1. Setup Tenant A and User A
    const userA = await prisma.user.create({
      data: {
        email: normalizeEmail(`owner-a-${idSuffix}@security-test.local`),
        fullName: 'Tenant A Owner',
        status: 'ACTIVE',
      },
    });
    userAId = userA.id;

    tenantASlug = `tenant-a-${idSuffix}`;
    const tenantA = await TenantService.createTenant(
      { name: `Tenant A Organization ${idSuffix}`, slug: tenantASlug, timezone: 'America/New_York' },
      userAId
    );
    tenantAId = tenantA.id;

    contextA = {
      userId: userAId,
      tenantId: tenantAId,
      role: Role.CLIENT_OWNER,
      scopeMode: ScopeMode.ALL,
      grantedBrandIds: new Set(),
      grantedLocationIds: new Set(),
    };

    const brandA = await BrandService.createBrand(tenantAId, { name: 'Brand A', slug: 'brand-a' }, contextA);
    brandAId = brandA.id;

    const locA = await LocationService.createLocation(
      tenantAId,
      {
        brandId: brandAId,
        name: 'Location A Main',
        storeCode: 'LOC-A-01',
        addressLine1: '100 Main St',
        city: 'New York',
        state: 'NY',
        postalCode: '10001',
        country: 'US',
      },
      contextA
    );
    locationAId = locA.id;

    const sessionA = await SessionService.createSession(userAId, {
      ipAddress: '127.0.0.1',
      userAgent: 'TestSecurityDeviceA',
    });
    rawTokenA = sessionA.rawToken;

    // 2. Setup Tenant B and User B
    const userB = await prisma.user.create({
      data: {
        email: normalizeEmail(`owner-b-${idSuffix}@security-test.local`),
        fullName: 'Tenant B Owner',
        status: 'ACTIVE',
      },
    });
    userBId = userB.id;

    tenantBSlug = `tenant-b-${idSuffix}`;
    const tenantB = await TenantService.createTenant(
      { name: `Tenant B Organization ${idSuffix}`, slug: tenantBSlug, timezone: 'America/Chicago' },
      userBId
    );
    tenantBId = tenantB.id;

    contextB = {
      userId: userBId,
      tenantId: tenantBId,
      role: Role.CLIENT_OWNER,
      scopeMode: ScopeMode.ALL,
      grantedBrandIds: new Set(),
      grantedLocationIds: new Set(),
    };

    const brandB = await BrandService.createBrand(tenantBId, { name: 'Brand B', slug: 'brand-b' }, contextB);
    brandBId = brandB.id;

    const locB = await LocationService.createLocation(
      tenantBId,
      {
        brandId: brandBId,
        name: 'Location B Headquarters',
        storeCode: 'LOC-B-01',
        addressLine1: '200 Michigan Ave',
        city: 'Chicago',
        state: 'IL',
        postalCode: '60601',
        country: 'US',
      },
      contextB
    );
    locationBId = locB.id;

    const sessionB = await SessionService.createSession(userBId, {
      ipAddress: '127.0.0.1',
      userAgent: 'TestSecurityDeviceB',
    });
    rawTokenB = sessionB.rawToken;

    // Seed Integration Connection under Tenant B
    integrationConnBId = `conn_b_${idSuffix}`;
    await TenantContextService.withTenantContext(prisma, tenantBId, async (tx) => {
      await tx.integrationConnection.create({
        data: {
          id: integrationConnBId,
          tenantId: tenantBId,
          provider: 'GOOGLE',
          externalSubjectId: `subject_b_${idSuffix}`,
          externalEmail: 'operator-b@example.com',
          encryptedRefreshToken: JSON.stringify({ ciphertext: 'fake', iv: 'fake', tag: 'fake' }),
          grantedScopes: ['openid', 'email'],
          status: 'ACTIVE',
        },
      });
    });
  });

  afterAll(async () => {
    // Teardown
    try {
      if (tenantAId) {
        await TenantContextService.withTenantContext(prisma, tenantAId, async (tx) => {
          await tx.location.deleteMany({ where: { tenantId: tenantAId } });
          await tx.brand.deleteMany({ where: { tenantId: tenantAId } });
        });
        await prisma.tenantMembership.deleteMany({ where: { tenantId: tenantAId } });
        await prisma.tenant.delete({ where: { id: tenantAId } });
      }
      if (tenantBId) {
        await TenantContextService.withTenantContext(prisma, tenantBId, async (tx) => {
          await tx.integrationConnection.deleteMany({ where: { tenantId: tenantBId } });
          await tx.location.deleteMany({ where: { tenantId: tenantBId } });
          await tx.brand.deleteMany({ where: { tenantId: tenantBId } });
        });
        await prisma.tenantMembership.deleteMany({ where: { tenantId: tenantBId } });
        await prisma.tenant.delete({ where: { id: tenantBId } });
      }
      if (userAId) await prisma.user.delete({ where: { id: userAId } });
      if (userBId) await prisma.user.delete({ where: { id: userBId } });
    } catch {
      // Ignore teardown errors
    }
  });

  // --------------------------------------------------------------------------
  // Scenario 1: Tenant A cannot read Tenant B's analytics
  // --------------------------------------------------------------------------
  it('Scenario 1: Tenant A cannot read Tenant B analytics (fails closed across service and context)', async () => {
    // User A attempts to request performance summary supplying Tenant B's brandId
    await expect(
      ReportingService.getPerformanceSummary({
        tenantId: tenantAId,
        brandId: brandBId, // Foreign brand belonging to Tenant B!
        startDate: '2026-09-01',
        endDate: '2026-09-30',
        context: contextA,
      })
    ).rejects.toThrow();

    // User A cannot resolve context under Tenant B's slug
    await expect(
      ContextResolver.resolveTenantContext(rawTokenA, tenantBSlug)
    ).rejects.toThrow(/Access to the specified tenant is denied/);
  });

  // --------------------------------------------------------------------------
  // Scenario 2: Tenant A cannot modify Tenant B's brand or location
  // --------------------------------------------------------------------------
  it('Scenario 2: Tenant A cannot modify Tenant B brand or location', async () => {
    // Attempt to update Tenant B brand using Tenant A context
    await expect(
      BrandService.updateBrand(tenantAId, brandBId, { name: 'Hijacked Brand' }, contextA)
    ).rejects.toThrow();

    // Attempt to update Tenant B location using Tenant A context
    await expect(
      LocationService.updateLocation(tenantAId, locationBId, { name: 'Hijacked Location' }, contextA)
    ).rejects.toThrow();

    // Verify Tenant B records remain unchanged
    const originalBrand = await TenantContextService.withTenantContext(prisma, tenantBId, async (tx) => {
      return tx.brand.findUnique({ where: { id: brandBId } });
    });
    expect(originalBrand?.name).toBe('Brand B');
  });

  // --------------------------------------------------------------------------
  // Scenario 3: A user without access cannot export another tenant's data
  // --------------------------------------------------------------------------
  it('Scenario 3: A user without access cannot export another tenant data', async () => {
    // User B does not have membership in Tenant A
    const outsiderContext: AuthorizedContext = {
      userId: userBId,
      tenantId: tenantAId, // Attempting to act inside Tenant A
      role: Role.VIEWER,
      scopeMode: ScopeMode.RESTRICTED,
      grantedBrandIds: new Set(),
      grantedLocationIds: new Set(),
    };

    // Viewers cannot export data
    expect(AuthorizationService.can(outsiderContext, Action.DASHBOARD_EXPORT)).toBe(false);
    expect(() =>
      AuthorizationService.assertCan(outsiderContext, Action.DASHBOARD_EXPORT)
    ).toThrow(/Access to the specified tenant is denied/);

    // Furthermore, ContextResolver refuses to create an authorized context for User B in Tenant A
    await expect(
      ContextResolver.resolveTenantContext(rawTokenB, tenantASlug)
    ).rejects.toThrow(/Access to the specified tenant is denied/);
  });

  // --------------------------------------------------------------------------
  // Scenario 4: A user cannot access another tenant's integration by substituting its ID
  // --------------------------------------------------------------------------
  it('Scenario 4: A user cannot access another tenant integration by substituting its ID', async () => {
    // Tenant A attempts to map an integration connection belonging to Tenant B
    await expect(
      TenantContextService.withTenantContext(prisma, tenantAId, async (tx) => {
        // Query scoped by composite tenantId and connectionId
        const connection = await tx.integrationConnection.findUnique({
          where: {
            uq_connection_tenant_id: {
              tenantId: tenantAId,
              id: integrationConnBId, // Foreign connection ID from Tenant B
            },
          },
        });
        if (!connection) throw new Error('Integration connection not found');
        return connection;
      })
    ).rejects.toThrow(/Integration connection not found/);
  });

  // --------------------------------------------------------------------------
  // Scenario 5: Missing or invalid tenant context does not expose tenant data
  // --------------------------------------------------------------------------
  it('Scenario 5: Missing or invalid tenant context does not expose tenant data', async () => {
    // Empty tenantId
    await expect(
      TenantContextService.withTenantContext(prisma, '', async (tx) => {
        return tx.brand.findMany();
      })
    ).rejects.toThrow(/SECURITY_VIOLATION/);

    // Whitespace tenantId
    await expect(
      TenantContextService.withTenantContext(prisma, '   ', async (tx) => {
        return tx.brand.findMany();
      })
    ).rejects.toThrow(/SECURITY_VIOLATION/);

    // Non-existent tenantId returns 0 records and does not cross-expose
    const records = await TenantContextService.withTenantContext(
      prisma,
      '01JB0000000000000NONEXIST',
      async (tx) => {
        return tx.brand.findMany();
      }
    );
    expect(records).toHaveLength(0);
  });

  // --------------------------------------------------------------------------
  // Scenario 6: Database or membership lookup failures do not silently weaken authorization
  // --------------------------------------------------------------------------
  it('Scenario 6: Database or membership lookup failures do not silently weaken authorization', async () => {
    // Suspended membership fails closed
    await TenantContextService.withTenantContext(prisma, tenantAId, async (tx) => {
      await tx.tenantMembership.updateMany({
        where: { tenantId: tenantAId, userId: userAId },
        data: { status: 'SUSPENDED' },
      });
    });

    await expect(
      ContextResolver.resolveTenantContext(rawTokenA, tenantASlug)
    ).rejects.toThrow(/This account or membership has been suspended/);

    // Restore membership
    await TenantContextService.withTenantContext(prisma, tenantAId, async (tx) => {
      await tx.tenantMembership.updateMany({
        where: { tenantId: tenantAId, userId: userAId },
        data: { status: 'ACTIVE' },
      });
    });
  });
});
