'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import {
  TenantSidebar,
  SafeTenantNavDto,
  SafeUserNavDto,
  AuthorizedTenantDto,
} from './tenant-sidebar';
import { TenantTopNav, BrandOption } from './tenant-top-nav';

interface TenantLayoutShellProps {
  tenant: SafeTenantNavDto;
  user: SafeUserNavDto;
  brands: BrandOption[];
  tenants?: AuthorizedTenantDto[] | undefined;
  children: React.ReactNode;
}

import { ActiveBrandProvider } from '@/providers/active-brand-context';
import { TenantContextProvider } from '@/providers/tenant-context';

export function TenantLayoutShell({
  tenant,
  user,
  brands,
  tenants,
  children,
}: TenantLayoutShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const isWebsite = pathname?.includes('/website');

  return (
    <TenantContextProvider tenant={tenant} user={user} tenants={tenants}>
      <ActiveBrandProvider brands={brands} tenantSlug={tenant.slug}>
        {isWebsite ? (
          <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
            {children}
          </div>
        ) : (
          <div className="flex min-h-screen bg-[var(--canvas)] text-slate-900">
            {/* ── Sidebar ── */}
            <TenantSidebar
              tenant={tenant}
              user={user}
              tenants={tenants}
              mobileOpen={mobileOpen}
              onCloseMobile={() => setMobileOpen(false)}
            />

            {/* ── Main content area with Top Navigation Bar ── */}
            <div className="flex flex-1 flex-col min-w-0 min-h-screen">
              {/* Top Navbar */}
              <TenantTopNav
                tenant={tenant}
                user={user}
                brands={brands}
                tenants={tenants}
                onToggleMobileSidebar={() => setMobileOpen((v) => !v)}
              />

              {/* Page Content */}
              <main className="flex-1 w-full overflow-y-auto">
                <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
                  {children}
                </div>
              </main>
            </div>
          </div>
        )}
      </ActiveBrandProvider>
    </TenantContextProvider>
  );
}
