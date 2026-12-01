import React, { useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { FounderTabId } from '@/types/founder';
import {
  LayoutDashboard, Scale, Bookmark, LineChart, Swords, Compass,
  Menu, X, PlusCircle, LogOut, FolderCheck,
} from 'lucide-react';

interface MenuItem {
  id: FounderTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const FounderSidebar: React.FC = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const founderTab = useNeevStore((s) => s.founderTab);
  const setFounderTab = useNeevStore((s) => s.setFounderTab);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);
  const user = useNeevStore((s) => s.user);
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);
  const logout = useNeevStore((s) => s.logout);

  const menuItems: MenuItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'current', label: 'Current Idea', icon: FolderCheck, badge: 'Vault' },
    { id: 'assistant', label: 'Startup Assistant', icon: Scale, badge: 'P2-P4' },
    { id: 'saved', label: 'My Saved Ideas', icon: Bookmark, badge: String(savedIdeas.length) },
    { id: 'research', label: 'Market Research', icon: LineChart },
    { id: 'competitors', label: 'Competitor Analysis', icon: Swords, badge: '15+' },
    { id: 'discover', label: 'Discover Opportunities', icon: Compass },
  ];

  const handleSelect = (id: FounderTabId) => {
    setFounderTab(id);
    setMobileOpen(false);
  };

  const initials = (user?.name || 'FR').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase();

  const NavContent = (
    <div className="flex flex-col justify-between h-full p-4 bg-[#EFE8DC] border-r border-[#DDD3C5]">
      <div className="space-y-5">
        <div className="flex items-center justify-between px-2 pt-1">
          <div className="flex items-center gap-2.5">
            <img
              src="/neev-icon.png"
              alt="Neev Logo"
              className="w-9 h-9 rounded-xl border border-[#DDD3C5] object-cover bg-[#F6F1E9] shrink-0"
            />
            <div>
              <div className="font-bold text-base text-[#231419] leading-tight">
                Neev {lockedBrandName ? `• ${lockedBrandName}` : ''}
              </div>
              <div className="text-[10px] font-medium text-[#5E4B51]">Where Big Dreams Find Their Foundation</div>
            </div>
          </div>
          <button type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation" className="lg:hidden p-1 text-[#5E4B51]">
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Founder Dashboard Navigation" className="flex flex-col gap-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = founderTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-white text-[#53162D] border border-[#DDD3C5] shadow-sm font-semibold'
                    : 'text-[#5E4B51] hover:text-[#231419] hover:bg-[#E8DFD1]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge && (
                  <span className="text-[10px] font-bold bg-[#F2E2E7] text-[#53162D] px-1.5 py-0.5 rounded">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="pt-2 border-t border-[#DDD3C5]">
          <button
            type="button"
            onClick={() => setActiveStep('phase1')}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#6B213D] bg-[#F2E2E7] hover:bg-[#FCEEF2] transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Pitch New Idea (Phase 1)</span>
          </button>
        </div>
      </div>

      <div className="pt-4 border-t border-[#DDD3C5] space-y-3">
        <div className="flex items-center gap-2.5 px-1">
          <div className="w-9 h-9 rounded-lg bg-[#6B213D] text-white flex items-center justify-center text-xs font-bold shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold text-[#231419] truncate">{user?.name || 'Founder'}</div>
            <div className="text-xs text-[#5E4B51] truncate">₹599 Pro Unlocked</div>
          </div>
        </div>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold text-[#5E4B51] hover:text-[#BA1A1A] hover:bg-[#FFDAD6]/40 border border-[#DDD3C5]"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out / Reset</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-white border-b border-[#DDD3C5] sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <img
            src="/neev-icon.png"
            alt="Neev"
            className="w-8 h-8 rounded-lg border border-[#DDD3C5] object-cover bg-[#F6F1E9]"
          />
          <span className="font-bold text-base text-[#231419]">Neev Dashboard</span>
        </div>
        <button type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation" className="p-2 rounded border border-[#DDD3C5]">
          <Menu className="w-5 h-5" />
        </button>
      </header>

      <aside className="hidden lg:block lg:w-64 lg:shrink-0 min-h-screen sticky top-0 h-screen">{NavContent}</aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="w-64 h-full">{NavContent}</div>
          <div className="flex-1 bg-black/30" onClick={() => setMobileOpen(false)} />
        </div>
      )}
    </>
  );
};
