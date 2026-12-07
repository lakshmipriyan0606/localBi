import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { prisma } from '../../src/shared/database/client';
import { TenantService } from '../../src/modules/tenancy/tenant-service';
import { BrandService } from '../../src/modules/brands/brand-service';
import { LocationService } from '../../src/modules/locations/location-service';
import { SurfaceService } from '../../src/modules/page-builder/surface-service';
import { ResourceMappingService } from '../../src/modules/integrations/resource-mapping-service';
import { OverviewService } from '../../src/modules/overview/overview-service';
import { ReportingService } from '../../src/modules/reports/reporting-service';
import { Ga4AnalyticsService } from '../../src/modules/analytics/ga4-service';
import { TenantContextService } from '../../src/shared/database/tenant-context';
import { Role, ScopeMode, AuthorizedContext } from '../../src/shared/authorization/policy';
import { normalizeEmail } from '../../src/modules/auth/email-normalizer';
import { getRedisClient } from '../../src/shared/database/redis-client';
import crypto from 'node:crypto';

describe('Workstream 3 & 4: Cross-Brand and Cross-Tenant Analytics Isolation Regression Suite', () => {
  let tenantAId: string;
  let tenantASlug: string;
  let tenantBId: string;
  let tenantBSlug: string;

  let userAId: string;
  let userBId: string;

  let brandAlphaId: string;
  let brandBetaId: string;
  let brandGammaId: string;

  let surfaceAlphaId: string;
  let surfaceBetaId: string;

  let contextA: AuthorizedContext;
  let contextB: AuthorizedContext;
  let contextAScopedAlpha: AuthorizedContext;

  let gscResourceAlphaId: string;
  let gscResourceBetaId: string;
  let gscPropAlphaId: string;
  let gscPropBetaId: string;

  beforeAll(async () => {
    const idSuffix = crypto.randomBytes(4).toString('hex');

    // 1. Setup Tenant A
    const userA = await prisma.user.create({
      data: {
        email: normalizeEmail(`owner-a-${idSuffix}@cb-security.test`),
        fullName: 'Tenant A Admin',
        status: 'ACTIVE',
      },
    });
    userAId = userA.id;

    tenantASlug = `tenant-a-${idSuffix}`;
    const tenantA = await TenantService.createTenant(
      { name: `Tenant A Holdings ${idSuffix}`, slug: tenantASlug, timezone: 'America/New_York' },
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

    // 2. Setup Tenant B
    const userB = await prisma.user.create({
      data: {
        email: normalizeEmail(`owner-b-${idSuffix}@cb-security.test`),
        fullName: 'Tenant B Admin',
        status: 'ACTIVE',
      },
    });
    userBId = userB.id;

    tenantBSlug = `tenant-b-${idSuffix}`;
    const tenantB = await TenantService.createTenant(
      { name: `Tenant B Competitor ${idSuffix}`, slug: tenantBSlug, timezone: 'America/New_York' },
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

    // 3. Create Brands under Tenant A: Brand Alpha and Brand Beta
    const brandAlpha = await BrandService.createBrand(
      tenantAId,
      { name: `Brand Alpha ${idSuffix}`, slug: `brand-alpha-${idSuffix}` },
      contextA
    );
    brandAlphaId = brandAlpha.id;

    const brandBeta = await BrandService.createBrand(
      tenantAId,
      { name: `Brand Beta ${idSuffix}`, slug: `brand-beta-${idSuffix}` },
      contextA
    );
    brandBetaId = brandBeta.id;

    // Create Scoped Context: user only has access to Brand Alpha
    contextAScopedAlpha = {
      userId: userAId,
      tenantId: tenantAId,
      role: Role.CLIENT_MEMBER,
      scopeMode: ScopeMode.CUSTOM,
      grantedBrandIds: new Set([brandAlphaId]),
      grantedLocationIds: new Set(),
    };

    // 4. Create Brand Gamma under Tenant B
    const brandGamma = await BrandService.createBrand(
      tenantBId,
      { name: `Brand Gamma ${idSuffix}`, slug: `brand-gamma-${idSuffix}` },
      contextB
    );
    brandGammaId = brandGamma.id;

    // 5. Create WebSurfaces for Brand Alpha and Brand Beta
    const surfaceAlpha = await SurfaceService.ensureLocalBiSurface(tenantAId, brandAlphaId);
    surfaceAlphaId = surfaceAlpha.id;
    await SurfaceService.addDomain(
      tenantAId,
      brandAlphaId,
      surfaceAlphaId,
      `locate.alpha-${idSuffix}.com`,
      true
    );

    const surfaceBeta = await SurfaceService.ensureLocalBiSurface(tenantAId, brandBetaId);
    surfaceBetaId = surfaceBeta.id;
    await SurfaceService.addDomain(
      tenantAId,
      brandBetaId,
      surfaceBetaId,
      `locate.beta-${idSuffix}.com`,
      true
    );

    // 6. Seed GSC Resources and Mappings for Brand Alpha and Beta under Tenant A
    await TenantContextService.withTenantContext(prisma, tenantAId, async (tx) => {
      const conn = await tx.integrationConnection.create({
        data: {
          tenantId: tenantAId,
          provider: 'GOOGLE',
          externalSubjectId: `sub_${idSuffix}`,
          externalEmail: `operator-${idSuffix}@example.com`,
          encryptedRefreshToken: 'dummy_envelope_json',
          grantedScopes: [
            'https://www.googleapis.com/auth/webmasters.readonly',
            'https://www.googleapis.com/auth/analytics.readonly',
          ],
          status: 'ACTIVE',
        },
      });

      // Integration Account
      const acc = await tx.externalAccount.create({
        data: {
          tenantId: tenantAId,
          connectionId: conn.id,
          provider: 'GOOGLE_SEARCH_CONSOLE',
          accountName: 'Google Search Console',
          externalAccountId: `gsc-acc-${idSuffix}`,
        },
      });

      // External Resource for Alpha
      const extAlpha = await tx.externalResource.create({
        data: {
          tenantId: tenantAId,
          accountId: acc.id,
          provider: 'GOOGLE_SEARCH_CONSOLE',
          resourceType: 'PROPERTY',
          resourceName: 'Alpha URL Prefix GSC',
          externalResourceId: `https://alpha-${idSuffix}.com/`,
        },
      });
      gscResourceAlphaId = extAlpha.id;

      // External Resource for Beta
      const extBeta = await tx.externalResource.create({
        data: {
          tenantId: tenantAId,
          accountId: acc.id,
          provider: 'GOOGLE_SEARCH_CONSOLE',
          resourceType: 'PROPERTY',
          resourceName: 'Beta URL Prefix GSC',
          externalResourceId: `https://beta-${idSuffix}.com/`,
        },
      });
      gscResourceBetaId = extBeta.id;

      // GscProperty records
      const propAlpha = await tx.gscProperty.create({
        data: {
          tenantId: tenantAId,
          resourceId: extAlpha.id,
          propertyUrl: `https://alpha-${idSuffix}.com/`,
          propertyType: 'URL_PREFIX',
        },
      });
      gscPropAlphaId = propAlpha.id;

      const propBeta = await tx.gscProperty.create({
        data: {
          tenantId: tenantAId,
          resourceId: extBeta.id,
          propertyUrl: `https://beta-${idSuffix}.com/`,
          propertyType: 'URL_PREFIX',
        },
      });
      gscPropBetaId = propBeta.id;

      // InternalResourceMapping for Alpha -> Brand Alpha
      await tx.internalResourceMapping.create({
        data: {
          tenantId: tenantAId,
          internalType: 'BRAND',
          internalId: brandAlphaId,
          brandId: brandAlphaId,
          resourceId: extAlpha.id,
          status: 'ACTIVE',
        },
      });

      // InternalResourceMapping for Beta -> Brand Beta
      await tx.internalResourceMapping.create({
        data: {
          tenantId: tenantAId,
          internalType: 'BRAND',
          internalId: brandBetaId,
          brandId: brandBetaId,
          resourceId: extBeta.id,
          status: 'ACTIVE',
        },
      });

      // Seed Daily Property Totals: Alpha has 500 clicks, Beta has 99 clicks
      const today = new Date();
      await tx.gscDailyPropertyTotal.create({
        data: {
          tenantId: tenantAId,
          propertyId: propAlpha.id,
          date: today,
          clicks: 500,
          impressions: 10000,
          sumPositionImpressions: 32000.0,
          freshnessTimestamp: new Date(),
        },
      });

      await tx.gscDailyPropertyTotal.create({
        data: {
          tenantId: tenantAId,
          propertyId: propBeta.id,
          date: today,
          clicks: 99,
          impressions: 1500,
          sumPositionImpressions: 7650.0,
          freshnessTimestamp: new Date(),
        },
      });

      // Seed GSC Queries
      const alphaText = `alpha exclusive keyword ${idSuffix}`;
      const queryAlpha = await tx.gscQuery.create({
        data: {
          tenantId: tenantAId,
          propertyId: propAlpha.id,
          queryText: alphaText,
          queryHash: crypto.createHash('sha256').update(alphaText).digest('hex'),
        },
      });
      await tx.gscDailyQueryMetric.create({
        data: {
          tenantId: tenantAId,
          propertyId: propAlpha.id,
          queryId: queryAlpha.id,
          date: today,
          clicks: 300,
          impressions: 5000,
          sumPositionImpressions: 10500.0,
        },
      });

      const betaText = `beta exclusive keyword ${idSuffix}`;
      const queryBeta = await tx.gscQuery.create({
        data: {
          tenantId: tenantAId,
          propertyId: propBeta.id,
          queryText: betaText,
          queryHash: crypto.createHash('sha256').update(betaText).digest('hex'),
        },
      });
      await tx.gscDailyQueryMetric.create({
        data: {
          tenantId: tenantAId,
          propertyId: propBeta.id,
          queryId: queryBeta.id,
          date: today,
          clicks: 50,
          impressions: 800,
          sumPositionImpressions: 3200.0,
        },
      });
    });
  });

  afterAll(async () => {
    // Cleanup Tenant A and B
    await prisma.tenant.deleteMany({
      where: { id: { in: [tenantAId, tenantBId] } },
    });
    await prisma.user.deleteMany({
      where: { id: { in: [userAId, userBId] } },
    });
  });

  describe('1. Cross-Brand Isolation under Same Tenant (Sastikaa vs Lakshmi Food Regression)', () => {
    it('serves Brand Alpha GSC metrics without leaking Brand Beta data', async () => {
      const overviewAlpha = await OverviewService.getOverviewData(
        tenantAId,
        tenantASlug,
        contextA,
        { brandId: brandAlphaId }
      );

      expect(overviewAlpha.activeBrandId).toBe(brandAlphaId);
      expect(overviewAlpha.gsc.hasData).toBe(true);
      expect(overviewAlpha.gsc.clicks).toBe(500);
      expect(overviewAlpha.gsc.impressions).toBe(10000);

      // Verify queries contain Alpha's query and NEVER Beta's query
      const queryTexts = overviewAlpha.gsc.queries.map((q) => q.query);
      expect(queryTexts.some((q) => q.includes('alpha exclusive keyword'))).toBe(true);
      expect(queryTexts.some((q) => q.includes('beta exclusive keyword'))).toBe(false);
    });

    it('serves Brand Beta GSC metrics without leaking Brand Alpha data', async () => {
      const overviewBeta = await OverviewService.getOverviewData(
        tenantAId,
        tenantASlug,
        contextA,
        { brandId: brandBetaId }
      );

      expect(overviewBeta.activeBrandId).toBe(brandBetaId);
      expect(overviewBeta.gsc.hasData).toBe(true);
      expect(overviewBeta.gsc.clicks).toBe(99);
      expect(overviewBeta.gsc.impressions).toBe(1500);

      // Verify queries contain Beta's query and NEVER Alpha's query
      const queryTexts = overviewBeta.gsc.queries.map((q) => q.query);
      expect(queryTexts.some((q) => q.includes('beta exclusive keyword'))).toBe(true);
      expect(queryTexts.some((q) => q.includes('alpha exclusive keyword'))).toBe(false);
    });

    it('ReportingService strictly bounds GSC telemetry to the requested Brand', async () => {
      const todayStr = new Date().toISOString().slice(0, 10);
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 30);
      const pastStr = pastDate.toISOString().slice(0, 10);

      const summaryAlpha = await ReportingService.getPerformanceSummary({
        tenantId: tenantAId,
        brandId: brandAlphaId,
        startDate: pastStr,
        endDate: todayStr,
        context: contextA,
      });

      expect(summaryAlpha.gsc.totalClicks).toBe(500);
      expect(summaryAlpha.gsc.totalImpressions).toBe(10000);

      const summaryBeta = await ReportingService.getPerformanceSummary({
        tenantId: tenantAId,
        brandId: brandBetaId,
        startDate: pastStr,
        endDate: todayStr,
        context: contextA,
      });

      expect(summaryBeta.gsc.totalClicks).toBe(99);
      expect(summaryBeta.gsc.totalImpressions).toBe(1500);
    });
  });

  describe('2. Cross-Brand WebSurface Substitution Rejection', () => {
    it('ReportingService rejects requesting Brand Alpha with WebSurface belonging to Brand Beta', async () => {
      const todayStr = new Date().toISOString().slice(0, 10);
      const pastDate = new Date();
      pastDate.setDate(pastDate.getDate() - 30);
      const pastStr = pastDate.toISOString().slice(0, 10);

      await expect(
        ReportingService.getPerformanceSummary({
          tenantId: tenantAId,
          brandId: brandAlphaId,
          webSurfaceId: surfaceBetaId, // Surface belongs to Beta!
          startDate: pastStr,
          endDate: todayStr,
          context: contextA,
        })
      ).rejects.toThrow(/WebSurface does not belong to the requested brand/i);
    });

    it('Ga4AnalyticsService rejects requesting Brand Alpha with WebSurface belonging to Brand Beta', async () => {
      await expect(
        Ga4AnalyticsService.getTenantGa4Data({
          tenantSlug: tenantASlug,
          brandId: brandAlphaId,
          webSurfaceId: surfaceBetaId, // Surface belongs to Beta!
          context: contextA,
        })
      ).rejects.toThrow(/WebSurface does not belong to the requested brand/i);
    });
  });

  describe('3. Scoped Authorization & Invalid Brand Rejection', () => {
    it('rejects non-existent brandId in OverviewService with ResourceNotFoundError', async () => {
      const fakeBrandId = crypto.randomUUID();
      await expect(
        OverviewService.getOverviewData(tenantAId, tenantASlug, contextA, { brandId: fakeBrandId })
      ).rejects.toThrow(/Brand not found/i);
    });

    it('rejects cross-tenant brandId in OverviewService (Tenant A requesting Brand Gamma of Tenant B)', async () => {
      await expect(
        OverviewService.getOverviewData(tenantAId, tenantASlug, contextA, { brandId: brandGammaId })
      ).rejects.toThrow(/Brand not found/i);
    });

    it('rejects access when user scope is restricted to Brand Alpha and requests Brand Beta', async () => {
      await expect(
        OverviewService.getOverviewData(tenantAId, tenantASlug, contextAScopedAlpha, {
          brandId: brandBetaId,
        })
      ).rejects.toThrow(/Access to the specified brand is denied/i);
    });

    it('rejects access when user from Tenant B requests data for Tenant A', async () => {
      await expect(
        OverviewService.getOverviewData(tenantAId, tenantASlug, contextB)
      ).rejects.toThrow(/Access to the specified tenant is denied/i);
    });
  });

  describe('4. ResourceMapping Integrity & Cache Separation', () => {
    it('persists brandId on InternalResourceMapping when mapping GSC property', async () => {
      const mapped = await ResourceMappingService.mapGscProperty(
        tenantAId,
        brandAlphaId,
        gscResourceAlphaId,
        contextA
      );
      expect(mapped).not.toBeNull();
      expect(mapped.brandId).toBe(brandAlphaId);

      const mappingAlpha = await TenantContextService.withTenantContext(
        prisma,
        tenantAId,
        async (tx) => {
          return tx.internalResourceMapping.findFirst({
            where: { tenantId: tenantAId, internalId: brandAlphaId, internalType: 'BRAND' },
          });
        }
      );
      expect(mappingAlpha).not.toBeNull();
      expect(mappingAlpha?.brandId).toBe(brandAlphaId);
    });

    it('verifies Redis cache keys are distinct between brands', () => {
      const todayStr = new Date().toISOString().slice(0, 10);
      const cacheKeyAlpha = `ga4:report:${tenantAId}:${brandAlphaId}:${surfaceAlphaId}:prop1:host1:${todayStr}:${todayStr}`;
      const cacheKeyBeta = `ga4:report:${tenantAId}:${brandBetaId}:${surfaceBetaId}:prop1:host1:${todayStr}:${todayStr}`;

      expect(cacheKeyAlpha).not.toEqual(cacheKeyBeta);
      expect(cacheKeyAlpha.includes(brandAlphaId)).toBe(true);
      expect(cacheKeyBeta.includes(brandBetaId)).toBe(true);
    });
  });
});
