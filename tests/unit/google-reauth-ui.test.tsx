// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom/vitest';
import { IntegrationsManager } from '@/features/integrations/components/integrations-manager';
import { AppApiError } from '@/lib/http/api-error';
import { browserClient } from '@/lib/http/browser-client';

const mockRefresh = vi.fn();
const mockPush = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => '/client/lakshmi-food/integrations',
  useRouter: () => ({
    push: mockPush,
    refresh: mockRefresh,
  }),
  useSearchParams: () => ({
    get: () => null,
  }),
}));

vi.mock('@/lib/http/browser-client', () => ({
  browserClient: {
    get: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/lib/notify', () => ({
  notify: {
    success: vi.fn(),
    error: vi.fn(),
    info: vi.fn(),
  },
}));

describe('IntegrationsManager - Google Re-authentication UX', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  const baseState = {
    connections: [
      {
        id: 'conn-1',
        provider: 'GOOGLE',
        externalEmail: 'lakshmipriyan0606@gmail.com',
        createdAt: '2026-10-01T00:00:00Z',
        lastUsedAt: '2026-10-07T00:00:00Z',
      },
    ],
    externalResources: [
      {
        id: 'res-gsc-1',
        provider: 'GOOGLE_SEARCH_CONSOLE',
        externalResourceId: 'https://lakshmipriyan-portfolio.vercel.app/',
        resourceType: 'PROPERTY' as const,
        resourceName: 'https://lakshmipriyan-portfolio.vercel.app/',
        accountName: 'Google Search Console',
      },
    ],
    internalMappings: [],
    brands: [{ id: 'brand-1', name: 'Lakshmi food', slug: 'lakshmi-food' }],
    locations: [],
  };

  it('shows expired state and Reconnect Google Account CTA when initial connection is EXPIRED', () => {
    render(
      <IntegrationsManager
        tenantSlug="lakshmi-food"
        tenantId="tenant-1"
        initialState={{
          ...baseState,
          connections: [],
          expiredConnections: [
            {
              id: 'conn-1',
              provider: 'GOOGLE',
              externalEmail: 'lakshmipriyan0606@gmail.com',
              status: 'EXPIRED',
            },
          ],
        }}
        userRole="CLIENT_OWNER"
      />
    );

    expect(screen.getByText('Google Authorization Expired')).toBeInTheDocument();
    expect(screen.getByText(/lakshmipriyan0606@gmail.com/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /reconnect google account/i })).toBeInTheDocument();
  });

  it('shows Reconnect Google Account banner on Step 2 when resource refresh fails with GOOGLE_AUTH_REVOKED', async () => {
    const user = userEvent.setup();
    vi.mocked(browserClient.post).mockRejectedValueOnce(
      new AppApiError({
        status: 401,
        code: 'GOOGLE_AUTH_REVOKED',
        message: 'Your Google authorization has expired or been revoked. Please reconnect your Google account.',
      })
    );

    render(
      <IntegrationsManager
        tenantSlug="lakshmi-food"
        tenantId="tenant-1"
        initialState={baseState}
        userRole="CLIENT_OWNER"
      />
    );

    const refreshBtn = screen.getByRole('button', { name: /check for new resources/i });
    await user.click(refreshBtn);

    await waitFor(() => {
      expect(screen.getByText('Google Authorization Expired')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /reconnect google account/i })).toBeInTheDocument();
  });
});
