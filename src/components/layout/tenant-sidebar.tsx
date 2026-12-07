'use client';

import { useState, useMemo } from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { LocalBiMark } from '@/components/brand/localbi-mark';
import { SafeTenantNavDto, SafeUserNavDto, AuthorizedTenantDto, getNavGroups } from './sidebar-nav-config';
import { SidebarNavList } from './sidebar-nav-list';
import { SidebarUserFooter } from './sidebar-user-footer';
import { drawerSlideVariants, backdropVariants, fadeInVariants } from '@/components/motion/motion-presets';

export type { SafeTenantNavDto, SafeUserNavDto, AuthorizedTenantDto };

export interface TenantSidebarProps {
  tenant: SafeTenantNavDto;
  user: SafeUserNavDto;
  tenants?: AuthorizedTenantDto[] | undefined;
  mobileOpen?: boolean | undefined;
  onCloseMobile?: (() => void) | undefined;
}

function SidebarContent({ tenant, user, onNavigate }: TenantSidebarProps & { onNavigate?: () => void }) {
  const groups = useMemo(
    () =>
      getNavGroups(tenant.slug, {
        role: user.role,
        tenantType: tenant.tenantType,
        plan: tenant.plan,
      }),
    [tenant.slug, user.role, tenant.tenantType, tenant.plan]
  );

  return (
    <div className="flex h-full flex-col bg-white">
      {/* ── Brand Header — strictly aligned with top nav h-14 (56px) ── */}
      <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200/85">
        <div className="flex items-center gap-2.5 min-w-0">
          <LocalBiMark size="sm" showLabel={false} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold tracking-tight text-slate-900 leading-none text-[15px]">
                local<span className="text-indigo-600">Bi</span>
              </span>
              <span className="inline-flex items-center px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200/60 font-mono">
                {tenant.plan || 'PRO'}
              </span>
            </div>
            <span className="block text-[10px] font-medium text-slate-400 tracking-tight truncate mt-0.5">
              {tenant.name || 'Local SEO Analytics'}
            </span>
          </div>
        </div>
      </div>

      {/* ── Navigation Items ── */}
      <SidebarNavList groups={groups} onNavigate={onNavigate} />

      {/* ── User Footer ── */}
      <SidebarUserFooter user={user} />
    </div>
  );
}

export function TenantSidebar({
  tenant,
  user,
  mobileOpen: controlledMobileOpen,
  onCloseMobile,
}: TenantSidebarProps) {
  const [internalMobileOpen, setInternalMobileOpen] = useState(false);
  const isMobileOpen = controlledMobileOpen !== undefined ? controlledMobileOpen : internalMobileOpen;
  const closeMobile = onCloseMobile || (() => setInternalMobileOpen(false));
  const shouldReduceMotion = useReducedMotion();

  return (
    <>
      <aside className="hidden lg:flex w-[264px] flex-shrink-0 flex-col border-r border-slate-200/85 bg-white min-h-screen z-20">
        <SidebarContent tenant={tenant} user={user} />
      </aside>

      <AnimatePresence>
        {isMobileOpen && (
          <>
            <motion.div
              key="mobile-sidebar-backdrop"
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="lg:hidden fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-xs"
              aria-hidden="true"
              onClick={closeMobile}
            />
            <motion.aside
              key="mobile-sidebar-drawer"
              variants={shouldReduceMotion ? fadeInVariants : drawerSlideVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="lg:hidden fixed top-0 left-0 bottom-0 z-50 w-[264px] bg-white shadow-xl overflow-y-auto"
              aria-label="Mobile navigation"
            >
              <div className="flex h-14 items-center justify-between px-4 border-b border-slate-200/85">
                <div className="flex items-center gap-2">
                  <LocalBiMark size="sm" showLabel={false} />
                  <span className="font-bold text-slate-900 text-[15px]">
                    local<span className="text-indigo-600">Bi</span>
                  </span>
                </div>
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={closeMobile}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <SidebarContent tenant={tenant} user={user} onNavigate={closeMobile} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
