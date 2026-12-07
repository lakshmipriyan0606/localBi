'use client';

import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { browserClient } from '@/lib/http/browser-client';
import { SafeUserNavDto } from './sidebar-nav-config';

interface SidebarUserFooterProps {
  user: SafeUserNavDto;
}

export function SidebarUserFooter({ user }: SidebarUserFooterProps) {
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await browserClient.post('/auth/logout');
    } finally {
      router.push('/login');
    }
  };

    const initials = (user.fullName || user.email.slice(0, 2))
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

    return (
      <div className="px-3 pb-3 pt-2 border-t border-slate-200/85 space-y-1.5 bg-white">
        <div className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg bg-slate-50/80 border border-slate-200/70">
          <div className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-white tracking-wider">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-semibold text-slate-800 truncate">
              {user.fullName || user.email.split('@')[0]}
            </div>
            <div className="text-[10px] text-slate-400 truncate font-mono">
              {user.email}
            </div>
          </div>
          <Badge
            variant="secondary"
            className="py-0 px-1.5 text-[9px] capitalize font-semibold flex-shrink-0"
          >
            {user.role.replace(/_/g, ' ').toLowerCase()}
          </Badge>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          id="workspace-sign-out-btn"
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-rose-50 hover:text-rose-700 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/20"
        >
          <LogOut className="h-3.5 w-3.5 text-slate-400" />
          <span>Sign Out</span>
        </button>
      </div>
    );
}
