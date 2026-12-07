import { prisma } from '@/shared/database/client';
import { TenantContextService } from '@/shared/database/tenant-context';
import { AuthorizedContext, AuthorizationService, ScopeMode } from '@/shared/authorization/policy';
import { AppError, createTenantAccessDeniedError, createResourceNotFoundError, createBrandAccessDeniedError } from '@/shared/errors';
import { getConfig } from '@/shared/config';

export interface OverviewLocationMapItem {
  id: string;
  name: string;
  region: 'us' | 'india' | 'other';
  countryCode: string;
  countryName: string;
  flag: string;
  lat: number;
  lng: number;
  users: number;
  conversions: number;
  rate: string;
  trend: number;
  isHq?: boolean;
  dataQualityWarning?: string | undefined;
}

export interface OverviewLocationRankingItem {
  rank: number;
  name: string;
  region: string;
  users: number;
  conversions: number;
  rate: string;
  trend: number;
  dataQualityWarning?: string | undefined;
}

export interface OverviewGscQueryItem {
  query: string;
  clicks: number;
  impressions: number;
  ctr: string;
  position: number;
}

export interface OverviewKeywordOpportunityItem {
  keyword: string;
  potential: 'High' | 'Medium' | 'Low';
}

export interface OverviewTrendPoint {
  date: string;
  clicks: number;
  impressions: number;
}

export interface OverviewOptions {
  brandId?: string | undefined;
  days?: number | undefined;
}

export interface OverviewMetricProvenance {
  userMetricType: 'daily_active_users_sum';
  userMetricDescription: string;
  conversionRateType: 'session_based' | 'user_based';
  conversionRateFormula: string;
  dataScope: string;
  qualityWarnings: string[];
}

export interface OverviewDataDto {
  isDemo: boolean;
  isConnected: boolean;       // true if at least one ACTIVE integrationConnection exists
  isDataReady: boolean;       // true if connected AND at least one resource is mapped for active brand
  dataReadiness: 'not_connected' | 'not_configured' | 'pending_sync' | 'syncing' | 'no_data' | 'ready';
  syncStatus: 'idle' | 'syncing' | 'synced' | 'error' | 'pending';
  lastSyncedAt: string | null;
  externalEmail: string | null;  // email of the connected Google account
  mappedResourcesCount: number;  // total mapped internal resources for active brand
  tenantName: string;
  tenantSlug: string;
  activeBrandId?: string;
  activeBrandName?: string;
  selectedDays: number;
  locationsCount: number;
  gbpLocationsCount: number;
  brandsCount: number;
  categoriesCount: number;
  brandTagline: string;
  storeBadgeName: string;
  storeBadgeIcon: string;
  marketingQuote: {
    quote: string;
    authorOrStore: string;
  };
  gbp: {
    profileViews: number;
    profileViewsDelta?: number;
    searchImpressions?: number;
    mapsImpressions?: number;
    calls: number;
    callsDelta?: number;
    directions: number;
    directionsDelta?: number;
    reviews: number;
    reviewsDelta?: number;
    websiteClicks?: number;
    photoViews: number;
    photoViewsDelta?: number;
    hasData: boolean;
    isMapped?: boolean;
  };
  gsc: {
    clicks: number;
    clicksDelta?: number;
    impressions: number;
    impressionsDelta?: number;
    ctr: number;
    ctrDelta?: number;
    position: number;
    positionDelta?: number;
    hasData: boolean;
    isMapped?: boolean;
    queries: OverviewGscQueryItem[];
    keywordOpportunities: OverviewKeywordOpportunityItem[];
    trendData: OverviewTrendPoint[];
  };
  web: {
    users: number;
    usersDelta?: number;
    sessions: number;
    sessionsDelta?: number;
    engagedSessions: number;
    engagedSessionsDelta?: number;
    conversionRate: number;
    conversionRateDelta?: number;
    conversions: number;
    conversionsDelta?: number;
    userMetricType?: 'daily_active_users_sum';
    conversionRateType?: 'session_based' | 'user_based';
    hasData: boolean;
    isMapped?: boolean;
    locations: OverviewLocationMapItem[];
    rankings: OverviewLocationRankingItem[];
  };
  metricProvenance?: OverviewMetricProvenance;
  dataQualityWarnings?: string[];
}

/**
 * Calculates percentage delta between current and previous period.
 * Explicitly handles previous === 0 according to Section 1.7.
 */
function calculateDeltaPercent(current: number, previous: number): number | undefined {
  if (previous === 0) {
    if (current === 0) return 0;
    // Previous is 0 and current > 0: comparison is undefined / new baseline
    return undefined;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

export class OverviewService {
  /**
   * Generates a safe, fully-populated fallback OverviewDataDto.
   */
  public static getFallbackOverviewData(
    tenantName: string,
    tenantSlug: string,
    options?: OverviewOptions
  ): OverviewDataDto {
    const safeName = tenantName || 'Organization';
    const selectedDays = options?.days && options.days > 0 ? options.days : 30;

    return {
      isDemo: false,
      isConnected: false,
      isDataReady: false,
      dataReadiness: 'not_connected',
      syncStatus: 'idle',
      lastSyncedAt: null,
      externalEmail: null,
      mappedResourcesCount: 0,
      tenantName: safeName,
      tenantSlug,
      activeBrandId: options?.brandId,
      activeBrandName: safeName,
      selectedDays,
      locationsCount: 0,
      gbpLocationsCount: 0,
      brandsCount: 0,
      categoriesCount: 0,
      brandTagline: 'Real-time local presence, search visibility, and customer analytics.',
      storeBadgeName: safeName.toUpperCase().slice(0, 16),
      storeBadgeIcon: '🏢',
      marketingQuote: {
        quote: `"Measurable local growth and customer reach for ${safeName}."`,
        authorOrStore: safeName,
      },
      gbp: {
        profileViews: 0,
        profileViewsDelta: undefined,
        searchImpressions: 0,
        mapsImpressions: 0,
        calls: 0,
        callsDelta: undefined,
        directions: 0,
        directionsDelta: undefined,
        reviews: 0,
        reviewsDelta: undefined,
        websiteClicks: 0,
        photoViews: 0,
        photoViewsDelta: undefined,
        hasData: false,
        isMapped: false,
      },
      gsc: {
        clicks: 0,
        clicksDelta: undefined,
        impressions: 0,
        impressionsDelta: undefined,
        ctr: 0,
        ctrDelta: undefined,
        position: 0,
        positionDelta: undefined,
        hasData: false,
        isMapped: false,
        queries: [],
        keywordOpportunities: [],
        trendData: [],
      },
      web: {
        users: 0,
        usersDelta: undefined,
        sessions: 0,
        sessionsDelta: undefined,
        engagedSessions: 0,
        engagedSessionsDelta: undefined,
        conversionRate: 0,
        conversionRateDelta: undefined,
        conversions: 0,
        conversionsDelta: undefined,
        userMetricType: 'daily_active_users_sum',
        conversionRateType: 'session_based',
        hasData: false,
        isMapped: false,
        locations: [],
        rankings: [],
      },
      metricProvenance: {
        userMetricType: 'daily_active_users_sum',
        userMetricDescription:
          'Sum of daily active users across selected date range (not deduplicated unique users across days).',
        conversionRateType: 'session_based',
        conversionRateFormula: 'Total conversions / Total web sessions * 100',
        dataScope:
          'GA4 analytics metrics reflect traffic from the active brand mapped property stream.',
        qualityWarnings: [],
      },
      dataQualityWarnings: [],
    };
  }

  /**
   * Fetches overview data for any tenant.
   * Strictly queries real data from PostgreSQL with Row-Level Security and active brand scoping.
   */
  public static async getOverviewData(
    tenantId: string,
    tenantSlug: string,
    context?: AuthorizedContext,
    options?: OverviewOptions
  ): Promise<OverviewDataDto> {
    if (context && context.tenantId !== tenantId) {
      throw createTenantAccessDeniedError(tenantId);
    }

    const selectedDays = options?.days && options.days > 0 ? options.days : 30;

    try {
      return await TenantContextService.withTenantContext(prisma, tenantId, async (tx) => {
        // 1. Tenant profile, brands, connections, and sync runs
        const [tenant, allBrands, connections, latestSyncRun] = await Promise.all([
          tx.tenant.findUnique({
            where: { id: tenantId },
            select: { id: true, name: true, slug: true },
          }),
          tx.brand.findMany({
            where: { tenantId, isArchived: false },
            select: { id: true, name: true, slug: true },
            orderBy: { name: 'asc' },
          }),
          tx.integrationConnection.findMany({
            where: { tenantId, status: 'ACTIVE' },
            select: { id: true, externalEmail: true },
            take: 1,
          }),
          tx.syncRun.findFirst({
            where: { tenantId },
            orderBy: { startedAt: 'desc' },
            select: { id: true, status: true, startedAt: true, completedAt: true, errorCode: true },
          }),
        ]);

        const tenantName = tenant?.name || 'Organization';
        const brandsCount = allBrands.length;

        // 2. Active Brand Resolution with strict ownership and authorization checks
        let activeBrand: { id: string; name: string; slug: string } | undefined;

        if (options?.brandId) {
          const foundBrand = allBrands.find((b) => b.id === options.brandId);
          if (!foundBrand) {
            throw createResourceNotFoundError('Brand', options.brandId);
          }
          if (context) {
            AuthorizationService.assertBrandAccess(context, foundBrand.id);
          }
          activeBrand = foundBrand;
        } else {
          // If no specific brand requested, respect user's authorized brand scopes
          const permittedBrands =
            context && context.scopeMode !== ScopeMode.ALL
              ? allBrands.filter((b) => context.grantedBrandIds.has(b.id))
              : allBrands;

          if (context && context.scopeMode !== ScopeMode.ALL && permittedBrands.length === 0) {
            throw createTenantAccessDeniedError(tenantId);
          }
          activeBrand = permittedBrands[0] || allBrands[0];
        }

        const activeBrandId = activeBrand?.id;
        const activeBrandName = activeBrand?.name || tenantName;

        // 3. Brand-scoped locations
        const brandLocations = await tx.location.findMany({
          where: {
            tenantId,
            isArchived: false,
            ...(activeBrandId ? { brandId: activeBrandId } : {}),
          },
          select: {
            id: true,
            name: true,
            city: true,
            state: true,
            country: true,
            storeCode: true,
            latitude: true,
            longitude: true,
          },
          orderBy: { name: 'asc' },
        });

        const locationsCount = brandLocations.length;
        const locationIds = brandLocations.map((l) => l.id);
        const categoriesCount = await tx.category.count({
          where: {
            tenantId,
            ...(activeBrandId ? { brandId: activeBrandId } : {}),
            status: 'ACTIVE',
          },
        });

        // 4. Mappings for the active brand (including brand-level, location-level, and websurface-level)
        const brandSurfaces = activeBrandId
          ? await tx.webSurface.findMany({
              where: { tenantId, brandId: activeBrandId },
              select: { id: true },
            })
          : [];
        const surfaceIds = brandSurfaces.map((s) => s.id);

        const brandMappings = activeBrandId
          ? await tx.internalResourceMapping.findMany({
              where: {
                tenantId,
                status: 'ACTIVE',
                OR: [
                  { internalId: activeBrandId },
                  { brandId: activeBrandId },
                  ...(surfaceIds.length > 0
                    ? [{ internalType: 'WEBSURFACE', internalId: { in: surfaceIds } }]
                    : []),
                  ...(locationIds.length > 0
                    ? [{ internalType: 'LOCATION', internalId: { in: locationIds } }]
                    : []),
                ],
              },
              include: { resource: true },
            })
          : [];

        const mappedResourcesCount = brandMappings.length;
        const isConnected = connections.length > 0;
        const isDataReady = isConnected && mappedResourcesCount > 0;
        const externalEmail = connections[0]?.externalEmail ?? null;

        // 5. Date boundaries (Current Period vs Previous Period)
        const currentEnd = new Date();
        const currentStart = new Date(currentEnd);
        currentStart.setDate(currentStart.getDate() - selectedDays);

        const previousEnd = new Date(currentStart);
        const previousStart = new Date(previousEnd);
        previousStart.setDate(previousStart.getDate() - selectedDays);

        // 6. Query GBP metrics (Current vs Previous)
        let gbpSearchViews = 0;
        let gbpMapsViews = 0;
        let gbpCalls = 0;
        let gbpDirections = 0;
        let gbpWebsiteClicks = 0;
        let prevGbpSearchViews = 0;
        let prevGbpMapsViews = 0;
        let prevGbpCalls = 0;
        let prevGbpDirections = 0;
        let hasGbpData = false;

        let totalReviews = 0;
        let gbpLocationsCount = 0;

        if (locationIds.length > 0) {
          const [currentMetrics, prevMetrics, aggReviews] = await Promise.all([
            tx.gbpDailyMetric.findMany({
              where: {
                tenantId,
                locationId: { in: locationIds },
                date: { gte: currentStart, lte: currentEnd },
              },
            }),
            tx.gbpDailyMetric.findMany({
              where: {
                tenantId,
                locationId: { in: locationIds },
                date: { gte: previousStart, lt: currentStart },
              },
            }),
            tx.gbpLocationAggregate.aggregate({
              where: { tenantId, locationId: { in: locationIds } },
              _sum: { totalReviewCount: true },
              _count: { id: true },
            }),
          ]);

          totalReviews = aggReviews._sum.totalReviewCount || 0;
          gbpLocationsCount = aggReviews._count.id || 0;

          if (currentMetrics.length > 0) {
            hasGbpData = true;
            for (const m of currentMetrics) {
              const val = Number(m.value) || 0;
              switch (m.metricType) {
                case 'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH':
                case 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH':
                  gbpSearchViews += val;
                  break;
                case 'BUSINESS_IMPRESSIONS_DESKTOP_MAPS':
                case 'BUSINESS_IMPRESSIONS_MOBILE_MAPS':
                  gbpMapsViews += val;
                  break;
                case 'CALL_CLICKS':
                  gbpCalls += val;
                  break;
                case 'BUSINESS_DIRECTION_REQUESTS':
                  gbpDirections += val;
                  break;
                case 'WEBSITE_CLICKS':
                  gbpWebsiteClicks += val;
                  break;
              }
            }
          }

          for (const m of prevMetrics) {
            const val = Number(m.value) || 0;
            switch (m.metricType) {
              case 'BUSINESS_IMPRESSIONS_DESKTOP_SEARCH':
              case 'BUSINESS_IMPRESSIONS_MOBILE_SEARCH':
                prevGbpSearchViews += val;
                break;
              case 'BUSINESS_IMPRESSIONS_DESKTOP_MAPS':
              case 'BUSINESS_IMPRESSIONS_MOBILE_MAPS':
                prevGbpMapsViews += val;
                break;
              case 'CALL_CLICKS':
                prevGbpCalls += val;
                break;
              case 'BUSINESS_DIRECTION_REQUESTS':
                prevGbpDirections += val;
                break;
            }
          }
        }

        const totalProfileViews = gbpSearchViews + gbpMapsViews;
        const prevTotalProfileViews = prevGbpSearchViews + prevGbpMapsViews;

        // 7. Resolve GSC Property mapped specifically to THIS active brand
        const gscResourceIds = brandMappings
          .filter((m) => m.resource?.provider === 'GOOGLE_SEARCH_CONSOLE')
          .map((m) => m.resourceId);

        let brandGscPropertyId: string | null = null;
        if (gscResourceIds.length > 0) {
          const prop = await tx.gscProperty.findFirst({
            where: { tenantId, resourceId: { in: gscResourceIds } },
            select: { id: true },
          });
          brandGscPropertyId = prop?.id || null;
        }

        let gscClicks = 0;
        let gscImpressions = 0;
        let gscSumPos = 0;
        let prevGscClicks = 0;
        let prevGscImpressions = 0;
        let prevGscSumPos = 0;
        let hasGscData = false;
        const gscTrend: OverviewTrendPoint[] = [];
        let queryRows: OverviewGscQueryItem[] = [];

        // STRICT TENANT & BRAND SCOPE: Only query GSC if a property is mapped to this brand!
        if (brandGscPropertyId) {
          const [currentTotals, prevTotals, currentQueries] = await Promise.all([
            tx.gscDailyPropertyTotal.findMany({
              where: {
                tenantId,
                propertyId: brandGscPropertyId,
                date: { gte: currentStart, lte: currentEnd },
              },
              orderBy: { date: 'asc' },
            }),
            tx.gscDailyPropertyTotal.findMany({
              where: {
                tenantId,
                propertyId: brandGscPropertyId,
                date: { gte: previousStart, lt: currentStart },
              },
            }),
            tx.gscDailyQueryMetric.findMany({
              where: {
                tenantId,
                propertyId: brandGscPropertyId,
                date: { gte: currentStart, lte: currentEnd },
              },
              include: { query: true },
            }),
          ]);

          if (currentTotals.length > 0) {
            hasGscData = true;
            for (const row of currentTotals) {
              gscClicks += row.clicks;
              gscImpressions += row.impressions;
              gscSumPos += row.sumPositionImpressions;
              gscTrend.push({
                date: row.date.toISOString().slice(0, 10),
                clicks: row.clicks,
                impressions: row.impressions,
              });
            }
          }

          for (const row of prevTotals) {
            prevGscClicks += row.clicks;
            prevGscImpressions += row.impressions;
            prevGscSumPos += row.sumPositionImpressions;
          }

          // Group and deduplicate Search Console queries by queryText
          const queryAggregationMap = new Map<
            string,
            { query: string; clicks: number; impressions: number; sumPos: number }
          >();

          for (const q of currentQueries) {
            const text = q.query?.queryText || 'Query';
            const existing = queryAggregationMap.get(text) || {
              query: text,
              clicks: 0,
              impressions: 0,
              sumPos: 0,
            };
            existing.clicks += q.clicks;
            existing.impressions += q.impressions;
            existing.sumPos += q.sumPositionImpressions;
            queryAggregationMap.set(text, existing);
          }

          queryRows = Array.from(queryAggregationMap.values())
            .map((item) => {
              const ctrVal =
                item.impressions > 0
                  ? Math.round((item.clicks / item.impressions) * 1000) / 10
                  : 0;
              const posVal =
                item.impressions > 0
                  ? Math.round((item.sumPos / item.impressions) * 10) / 10
                  : 0;
              return {
                query: item.query,
                clicks: item.clicks,
                impressions: item.impressions,
                ctr: `${ctrVal}%`,
                position: posVal,
              };
            })
            .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions)
            .slice(0, 100);
        }

        const ctr = gscImpressions > 0 ? Math.round((gscClicks / gscImpressions) * 1000) / 10 : 0;
        const avgPos = gscImpressions > 0 ? Math.round((gscSumPos / gscImpressions) * 10) / 10 : 0;

        const prevCtr =
          prevGscImpressions > 0
            ? Math.round((prevGscClicks / prevGscImpressions) * 1000) / 10
            : 0;
        const prevAvgPos =
          prevGscImpressions > 0
            ? Math.round((prevGscSumPos / prevGscImpressions) * 10) / 10
            : 0;

        // 8. GA4 Web Analytics & Real Conversions (Leads + Inbound Calls)
        const [currentGa4, prevGa4] = await Promise.all([
          tx.ga4DailyMetric.findMany({
            where: {
              tenantId,
              ...(activeBrandId ? { brandId: activeBrandId } : {}),
              date: { gte: currentStart, lte: currentEnd },
            },
          }),
          tx.ga4DailyMetric.findMany({
            where: {
              tenantId,
              ...(activeBrandId ? { brandId: activeBrandId } : {}),
              date: { gte: previousStart, lt: currentStart },
            },
          }),
        ]);

        let webUsers = 0;
        let webSessions = 0;
        let webEngagedSessions = 0;
        let webGa4KeyEvents = 0;
        for (const row of currentGa4) {
          webUsers += row.activeUsers;
          webSessions += row.sessions;
          webEngagedSessions += row.engagedSessions;
          webGa4KeyEvents += row.keyEvents;
        }

        let prevWebUsers = 0;
        let prevWebSessions = 0;
        let prevWebEngagedSessions = 0;
        let prevWebGa4KeyEvents = 0;
        for (const row of prevGa4) {
          prevWebUsers += row.activeUsers;
          prevWebSessions += row.sessions;
          prevWebEngagedSessions += row.engagedSessions;
          prevWebGa4KeyEvents += row.keyEvents;
        }

        // Aggregate brand-scoped application leads and calls (deduplicating calls linked to leads)
        const [currentLeads, prevLeads, currentDirectCalls, prevDirectCalls] = await Promise.all([
          tx.lead.count({
            where: {
              tenantId,
              ...(activeBrandId ? { brandId: activeBrandId } : {}),
              createdAt: { gte: currentStart, lte: currentEnd },
            },
          }),
          tx.lead.count({
            where: {
              tenantId,
              ...(activeBrandId ? { brandId: activeBrandId } : {}),
              createdAt: { gte: previousStart, lt: currentStart },
            },
          }),
          tx.call.count({
            where: {
              tenantId,
              ...(activeBrandId ? { brandId: activeBrandId } : {}),
              direction: 'INBOUND',
              status: { in: ['ANSWERED', 'COMPLETED'] },
              leadId: null,
              startedAt: { gte: currentStart, lte: currentEnd },
            },
          }),
          tx.call.count({
            where: {
              tenantId,
              ...(activeBrandId ? { brandId: activeBrandId } : {}),
              direction: 'INBOUND',
              status: { in: ['ANSWERED', 'COMPLETED'] },
              leadId: null,
              startedAt: { gte: previousStart, lt: currentStart },
            },
          }),
        ]);

        const appConversions = currentLeads + currentDirectCalls;
        const prevAppConversions = prevLeads + prevDirectCalls;

        // Total conversions: prefer GA4 keyEvents if available, otherwise application conversions
        const totalConversions = webGa4KeyEvents > 0 ? webGa4KeyEvents : appConversions;
        const prevTotalConversions = prevWebGa4KeyEvents > 0 ? prevWebGa4KeyEvents : prevAppConversions;

        // In GA4 and standard analytics, conversion rate is session-based (totalConversions / webSessions)
        const isSessionBased = webSessions > 0;
        const convDenominator = isSessionBased ? webSessions : webUsers;
        const webConversionRate = convDenominator > 0
          ? Math.round((totalConversions / convDenominator) * 1000) / 10
          : 0;

        const prevIsSessionBased = prevWebSessions > 0;
        const prevConvDenominator = prevIsSessionBased ? prevWebSessions : prevWebUsers;
        const prevWebConversionRate = prevConvDenominator > 0
          ? Math.round((prevTotalConversions / prevConvDenominator) * 1000) / 10
          : 0;

        const hasGa4Data = currentGa4.length > 0;
        const isWebMapped = brandMappings.some((m) => m.resource?.provider === 'GOOGLE_ANALYTICS_4');
        const hasWebData = hasGa4Data || appConversions > 0 || isWebMapped;

        const dataQualityWarnings: string[] = [];
        const appConfig = getConfig();
        if (!appConfig.ENABLE_GBP_SYNC) {
          dataQualityWarnings.push(
            'Google Business Profile synchronization is currently disabled by system configuration.'
          );
        } else if (latestSyncRun?.errorCode === 'QUOTA_EXCEEDED' || latestSyncRun?.errorCode === 'RATE_LIMITED') {
          dataQualityWarnings.push(
            'Google Business Profile data synchronization is temporarily paused due to external API quota limits.'
          );
        }
        if (currentGa4.length > 0) {
          dataQualityWarnings.push(
            'Web Users represents the sum of daily active users across the date range, not deduplicated unique users across days.'
          );
        }
        if (totalConversions > webSessions && webSessions > 0) {
          dataQualityWarnings.push(
            'Total web conversions exceed tracked web sessions (direct phone calls or offline conversions included).'
          );
        }

        // Group conversions and visitor events by location
        const leadMap = new Map<string, number>();
        const callMap = new Map<string, number>();
        const eventMap = new Map<string, number>();

        if (locationIds.length > 0) {
          const [leadsByLocation, callsByLocation, eventsByLocation] = await Promise.all([
            tx.lead.groupBy({
              by: ['storeId'],
              where: {
                tenantId,
                storeId: { in: locationIds },
                createdAt: { gte: currentStart, lte: currentEnd },
              },
              _count: { id: true },
            }),
            tx.call.groupBy({
              by: ['storeId'],
              where: {
                tenantId,
                storeId: { in: locationIds },
                direction: 'INBOUND',
                status: { in: ['ANSWERED', 'COMPLETED'] },
                leadId: null,
                startedAt: { gte: currentStart, lte: currentEnd },
              },
              _count: { id: true },
            }),
            tx.attributionEvent.findMany({
              where: {
                tenantId,
                storeId: { in: locationIds },
                occurredAt: { gte: currentStart, lte: currentEnd },
              },
              select: {
                storeId: true,
                visitorId: true,
                sessionId: true,
                id: true,
              },
            }),
          ]);

          for (const l of leadsByLocation) {
            if (l.storeId) leadMap.set(l.storeId, l._count.id);
          }
          for (const c of callsByLocation) {
            if (c.storeId) callMap.set(c.storeId, c._count.id);
          }

          // Deduplicate repeated events by the same visitor to compute honest distinct users per location
          const userSetByLocation = new Map<string, Set<string>>();
          for (const e of eventsByLocation) {
            if (!e.storeId) continue;
            const set = userSetByLocation.get(e.storeId) || new Set<string>();
            set.add(e.visitorId || e.sessionId || e.id);
            userSetByLocation.set(e.storeId, set);
          }
          for (const [storeId, userSet] of userSetByLocation.entries()) {
            eventMap.set(storeId, userSet.size);
          }
        }

        // Real locations for Map (Strictly using validated persisted coordinates)
        const realMapLocations: OverviewLocationMapItem[] = brandLocations.map((loc, idx) => {
          const isUS = loc.country.toUpperCase() === 'US' || loc.country.toUpperCase() === 'USA';
          const isIN = loc.country.toUpperCase() === 'IN' || loc.country.toUpperCase() === 'IND';
          const region: 'us' | 'india' | 'other' = isUS ? 'us' : isIN ? 'india' : 'other';
          const flag = isUS ? '🇺🇸' : isIN ? '🇮🇳' : '🌐';

          const isValidCoord =
            typeof loc.latitude === 'number' &&
            !isNaN(loc.latitude) &&
            loc.latitude >= -90 &&
            loc.latitude <= 90 &&
            typeof loc.longitude === 'number' &&
            !isNaN(loc.longitude) &&
            loc.longitude >= -180 &&
            loc.longitude <= 180 &&
            !(loc.latitude === 0 && loc.longitude === 0);

          const convs = (leadMap.get(loc.id) || 0) + (callMap.get(loc.id) || 0);
          const recordedUsers = eventMap.get(loc.id) || 0;
          let rate: string;
          let warning: string | undefined;

          // Requirement 1 & 2 & 3: Never fabricate users via Math.max(users, conversions).
          // Define user-based conversion rate honestly. Handle zero denominators and conversions exceeding users.
          if (recordedUsers === 0) {
            if (convs === 0) {
              rate = '0.0%';
            } else {
              rate = 'N/A';
              warning = 'Conversions recorded without online web visits (direct phone or offline inquiries)';
            }
          } else {
            const rawRate = (convs / recordedUsers) * 100;
            rate = `${rawRate.toFixed(1)}%`;
            if (convs > recordedUsers) {
              warning = 'Direct calls or conversions exceed online visitors (omnichannel/offline inquiries)';
            }
          }

          if (warning && !dataQualityWarnings.includes('One or more locations recorded conversions exceeding tracked online visitors.')) {
            dataQualityWarnings.push('One or more locations recorded conversions exceeding tracked online visitors.');
          }

          return {
            id: loc.id,
            name: loc.name,
            region,
            countryCode: loc.country.toUpperCase(),
            countryName: isUS ? 'United States' : isIN ? 'India' : loc.country,
            flag,
            lat: isValidCoord ? loc.latitude! : 0,
            lng: isValidCoord ? loc.longitude! : 0,
            users: recordedUsers,
            conversions: convs,
            rate,
            trend: 0,
            isHq: idx === 0,
            dataQualityWarning: warning,
          };
        });

        // Real location rankings (Strictly from real database records, zero synthetic multipliers)
        const realRankings: OverviewLocationRankingItem[] = brandLocations
          .map((loc) => {
            const convs = (leadMap.get(loc.id) || 0) + (callMap.get(loc.id) || 0);
            const recordedUsers = eventMap.get(loc.id) || 0;
            let rate: string;
            let warning: string | undefined;

            if (recordedUsers === 0) {
              if (convs === 0) {
                rate = '0.0%';
              } else {
                rate = 'N/A';
                warning = 'Conversions recorded without online web visits (direct phone or offline inquiries)';
              }
            } else {
              const rawRate = (convs / recordedUsers) * 100;
              rate = `${rawRate.toFixed(1)}%`;
              if (convs > recordedUsers) {
                warning = 'Direct calls or conversions exceed online visitors (omnichannel/offline inquiries)';
              }
            }

            return {
              rank: 1,
              name: loc.name,
              region: loc.country.toUpperCase(),
              users: recordedUsers,
              conversions: convs,
              rate,
              trend: 0,
              dataQualityWarning: warning,
            };
          })
          .sort((a, b) => b.conversions - a.conversions || b.users - a.users)
          .map((item, idx) => ({ ...item, rank: idx + 1 }));

        // 9. Derive Sync Status and Honest Data Readiness State
        const syncStatus: 'idle' | 'syncing' | 'synced' | 'error' | 'pending' =
          latestSyncRun?.status === 'RUNNING'
            ? 'syncing'
            : latestSyncRun?.status === 'FAILED' || latestSyncRun?.status === 'ABORTED_ORPHAN'
            ? 'error'
            : latestSyncRun?.status === 'COMPLETED'
            ? 'synced'
            : latestSyncRun
            ? 'idle'
            : 'pending';

        let dataReadiness:
          | 'not_connected'
          | 'not_configured'
          | 'pending_sync'
          | 'syncing'
          | 'no_data'
          | 'ready' = 'not_connected';

        if (!isConnected) {
          dataReadiness = 'not_connected';
        } else if (mappedResourcesCount === 0) {
          dataReadiness = 'not_configured';
        } else if (syncStatus === 'syncing') {
          dataReadiness = 'syncing';
        } else if (hasGscData || hasGbpData || hasGa4Data || totalReviews > 0 || appConversions > 0) {
          dataReadiness = 'ready';
        } else {
          dataReadiness = 'no_data';
        }

        const brandGbpMapped =
          brandMappings.some((m) => m.resource?.provider === 'GOOGLE_BUSINESS_PROFILE') ||
          (locationIds.length > 0 && brandMappings.some((m) => m.internalType === 'LOCATION'));

        return {
          isDemo: false,
          isConnected,
          isDataReady,
          dataReadiness,
          syncStatus,
          lastSyncedAt: latestSyncRun?.startedAt ? latestSyncRun.startedAt.toISOString() : null,
          externalEmail,
          mappedResourcesCount,
          tenantName,
          tenantSlug,
          activeBrandId,
          activeBrandName,
          selectedDays,
          locationsCount,
          gbpLocationsCount,
          brandsCount,
          categoriesCount,
          brandTagline: 'Real-time local presence, search visibility, and customer analytics.',
          storeBadgeName: activeBrandName.toUpperCase().slice(0, 16),
          storeBadgeIcon: '🏢',
          marketingQuote: {
            quote: `"Measurable local growth and customer reach for ${activeBrandName}."`,
            authorOrStore: activeBrandName,
          },
          gbp: {
            profileViews: totalProfileViews,
            profileViewsDelta: calculateDeltaPercent(totalProfileViews, prevTotalProfileViews),
            searchImpressions: gbpSearchViews,
            mapsImpressions: gbpMapsViews,
            calls: gbpCalls,
            callsDelta: calculateDeltaPercent(gbpCalls, prevGbpCalls),
            directions: gbpDirections,
            directionsDelta: calculateDeltaPercent(gbpDirections, prevGbpDirections),
            reviews: totalReviews,
            reviewsDelta: undefined,
            websiteClicks: gbpWebsiteClicks,
            photoViews: gbpWebsiteClicks,
            photoViewsDelta: undefined,
            hasData: hasGbpData || totalReviews > 0,
            isMapped: brandGbpMapped,
          },
          gsc: {
            clicks: gscClicks,
            clicksDelta: calculateDeltaPercent(gscClicks, prevGscClicks),
            impressions: gscImpressions,
            impressionsDelta: calculateDeltaPercent(gscImpressions, prevGscImpressions),
            ctr,
            ctrDelta: calculateDeltaPercent(ctr, prevCtr),
            position: avgPos,
            positionDelta:
              prevAvgPos > 0
                ? Math.round(((avgPos - prevAvgPos) / prevAvgPos) * 1000) / 10
                : undefined,
            hasData: hasGscData,
            isMapped: Boolean(brandGscPropertyId),
            queries: queryRows,
            keywordOpportunities: [],
            trendData: gscTrend,
          },
          web: {
            users: webUsers,
            usersDelta: calculateDeltaPercent(webUsers, prevWebUsers),
            sessions: webSessions,
            sessionsDelta: calculateDeltaPercent(webSessions, prevWebSessions),
            engagedSessions: webEngagedSessions,
            engagedSessionsDelta: calculateDeltaPercent(webEngagedSessions, prevWebEngagedSessions),
            conversionRate: webConversionRate,
            conversionRateDelta: calculateDeltaPercent(webConversionRate, prevWebConversionRate),
            conversions: totalConversions,
            conversionsDelta: calculateDeltaPercent(totalConversions, prevTotalConversions),
            userMetricType: 'daily_active_users_sum',
            conversionRateType: isSessionBased ? 'session_based' : 'user_based',
            hasData: hasWebData,
            isMapped: isWebMapped,
            locations: realMapLocations,
            rankings: realRankings,
          },
          metricProvenance: {
            userMetricType: 'daily_active_users_sum',
            userMetricDescription:
              'Sum of daily active users across selected date range (not deduplicated unique users across days).',
            conversionRateType: isSessionBased ? 'session_based' : 'user_based',
            conversionRateFormula: isSessionBased
              ? 'Total conversions / Total web sessions * 100'
              : 'Total conversions / Daily active users sum * 100',
            dataScope:
              "GA4 analytics metrics reflect traffic from the active brand's mapped GA4 property stream. If corporate domain and LocalBi storefront share the same measurement stream, figures represent combined property traffic.",
            qualityWarnings: dataQualityWarnings,
          },
          dataQualityWarnings,
        };
      });
    } catch (err) {
      if (err instanceof AppError) {
        throw err;
      }
      console.error('[OverviewService.getOverviewData] Unexpected error, returning safe fallback:', err);
      return this.getFallbackOverviewData(tenantSlug, tenantSlug, options);
    }
  }
}
