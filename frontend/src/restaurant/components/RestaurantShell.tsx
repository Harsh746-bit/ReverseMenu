import { useState, type FormEvent, type ReactNode } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bell,
  Bookmark,
  Calculator,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Flame,
  LayoutDashboard,
  LineChart,
  LogOut,
  Menu,
  PlusSquare,
  Search,
  Settings,
  Store,
  Tag,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Avatar, Badge, Button } from "@/components";
import { useAuth } from "@/hooks/useAuth";
import { SwitchDemoRoleButton } from "@/shared/DemoPortal";
import type { RestaurantProfileData } from "@/types/api";
import { cn } from "@/utils/cn";

interface SidebarGroup {
  label: string;
  items: Array<{
    label: string;
    to: string;
    icon: ReactNode;
    end?: boolean;
    badge?: number;
  }>;
}

export function RestaurantShell({
  pageTitle,
  breadcrumb,
  profile,
  unreadNotifications,
  savedCount,
  globalSearch,
  onGlobalSearchChange,
  onGlobalSearchSubmit,
  onToggleAvailability,
  isUpdatingAvailability,
  children,
}: {
  pageTitle: string;
  breadcrumb?: string;
  profile: RestaurantProfileData | undefined;
  unreadNotifications: number;
  savedCount: number;
  globalSearch: string;
  onGlobalSearchChange: (val: string) => void;
  onGlobalSearchSubmit: (e: FormEvent) => void;
  onToggleAvailability: () => void;
  isUpdatingAvailability: boolean;
  children: ReactNode;
}) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navGroups: SidebarGroup[] = [
    {
      label: "WORKSPACE",
      items: [
        { label: "Overview", to: "/restaurant", icon: <LayoutDashboard className="h-4 w-4" />, end: true },
        { label: "Campus Demands", to: "/restaurant/demands", icon: <Flame className="h-4 w-4" /> },
        {
          label: "Saved Demands",
          to: "/restaurant/saved",
          icon: <Bookmark className="h-4 w-4" />,
          badge: savedCount > 0 ? savedCount : undefined,
        },
      ],
    },
    {
      label: "BUSINESS",
      items: [
        { label: "My Offers", to: "/restaurant/offers", icon: <Tag className="h-4 w-4" />, end: true },
        { label: "Create Offer", to: "/restaurant/offers/new", icon: <PlusSquare className="h-4 w-4" /> },
        { label: "Kitchen Management", to: "/restaurant/kitchen", icon: <ChefHat className="h-4 w-4" /> },
      ],
    },
    {
      label: "INTELLIGENCE",
      items: [
        { label: "Profitability", to: "/restaurant/profitability", icon: <Calculator className="h-4 w-4" /> },
        { label: "Demand Forecasting", to: "/restaurant/forecasting", icon: <LineChart className="h-4 w-4" /> },
        { label: "Analytics", to: "/restaurant/analytics", icon: <BarChart3 className="h-4 w-4" /> },
      ],
    },
    {
      label: "ACCOUNT",
      items: [
        {
          label: "Notifications",
          to: "/restaurant/notifications",
          icon: <Bell className="h-4 w-4" />,
          badge: unreadNotifications > 0 ? unreadNotifications : undefined,
        },
        { label: "Restaurant Profile", to: "/restaurant/profile", icon: <Store className="h-4 w-4" /> },
        { label: "Settings", to: "/restaurant/settings", icon: <Settings className="h-4 w-4" /> },
      ],
    },
  ];

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const renderSidebarContent = (onNavigate?: () => void, collapsed = false) => (
    <div className="flex h-full flex-col bg-[#101828] text-white">
      <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
        <Link to="/restaurant" onClick={onNavigate} className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          {!collapsed && (
            <div className="min-w-0">
              <span className="block truncate text-sm font-extrabold tracking-tight text-white">ReverseMenu</span>
              <span className="block truncate text-[11px] font-medium text-slate-400">Restaurant Partner</span>
            </div>
          )}
        </Link>
        {!onNavigate && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:inline-flex"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        )}
        {onNavigate && (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <nav className="rm-dark-scrollbar flex-1 space-y-5 overflow-y-auto px-3 py-4" aria-label="Restaurant navigation">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {group.label}
              </p>
            )}
            <div className="mt-1.5 space-y-1">
              {group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={onNavigate}
                  title={collapsed ? item.label : undefined}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center rounded-xl px-3 py-2 text-sm font-medium transition-colors",
                      collapsed ? "justify-center" : "justify-between",
                      isActive
                        ? "bg-[#FC8019] text-white font-semibold shadow-sm"
                        : "text-slate-300 hover:bg-white/10 hover:text-white"
                    )
                  }
                >
                  <span className="flex items-center gap-2.5 truncate">
                    {item.icon}
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </span>
                  {!collapsed && item.badge !== undefined && (
                    <span className="ml-2 inline-flex min-w-[20px] items-center justify-center rounded-full bg-white/15 px-1.5 py-0.5 text-[11px] font-bold text-white">
                      {item.badge}
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>

      <div className="shrink-0 border-t border-white/10 p-3.5 space-y-2.5">
        {profile && (
          <div className={cn("flex items-center gap-2.5", collapsed && "justify-center")}>
            <Avatar name={profile.restaurant_name} size="sm" />
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-bold text-white">{profile.restaurant_name}</p>
                <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span
                    className={cn(
                      "h-2 w-2 rounded-full",
                      profile.is_available ? "bg-emerald-400" : "bg-amber-400"
                    )}
                  />
                  <span>{profile.is_available ? "Online & Accepting" : "Paused"}</span>
                </p>
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          title={collapsed ? "Logout" : undefined}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-50"
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!collapsed && <span>{loggingOut ? "Signing out..." : "Logout"}</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F6F7FB] text-[#101828]">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 transition-all duration-200 lg:block lg:sticky lg:top-0 lg:h-screen",
          sidebarCollapsed ? "w-[76px]" : "w-64"
        )}
      >
        {renderSidebarContent(undefined, sidebarCollapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileOpen(false)} />
          <div className="relative z-10 w-72 max-w-[85vw]">
            {renderSidebarContent(() => setMobileOpen(false))}
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-[#E4E7EC] bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#E4E7EC] text-[#101828] lg:hidden"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                {breadcrumb && (
                  <p className="truncate text-[11px] font-medium text-[#667085]">{breadcrumb}</p>
                )}
                <h1 className="truncate text-lg font-bold text-[#101828]">{pageTitle}</h1>
              </div>
            </div>

            <div className="flex flex-1 items-center justify-end gap-2.5 sm:gap-3">
              <form onSubmit={onGlobalSearchSubmit} className="relative hidden md:block w-64 lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
                <input
                  type="search"
                  value={globalSearch}
                  onChange={(e) => onGlobalSearchChange(e.target.value)}
                  placeholder="Search campus demands..."
                  aria-label="Global restaurant demand search"
                  className="h-9 w-full rounded-xl border border-[#E4E7EC] bg-[#F6F7FB] pl-9 pr-3 text-xs text-[#101828] placeholder:text-[#667085] focus:border-[#FC8019] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#FC8019]/20"
                />
              </form>

              <Link
                to="/restaurant/notifications"
                aria-label="Notifications"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E4E7EC] bg-white text-[#667085] hover:bg-zinc-50 hover:text-[#101828]"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FC8019] px-1 text-[10px] font-bold text-white">
                    {unreadNotifications}
                  </span>
                )}
              </Link>

              {profile && (
                <>
                  <SwitchDemoRoleButton className="hidden sm:inline-flex" />
                  <Button
                    variant={profile.is_available ? "outline" : "primary"}
                    size="sm"
                    isLoading={isUpdatingAvailability}
                    onClick={onToggleAvailability}
                    className="hidden sm:inline-flex"
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        profile.is_available ? "bg-[#047857]" : "bg-white"
                      )}
                    />
                    <span>{profile.is_available ? "Online" : "Paused"}</span>
                  </Button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setAccountMenuOpen((prev) => !prev)}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#E4E7EC] bg-white px-2.5 py-1.5 text-left hover:bg-zinc-50"
                      aria-expanded={accountMenuOpen}
                    >
                      <Avatar name={profile.restaurant_name} size="sm" />
                      <span className="hidden max-w-[130px] truncate text-xs font-semibold text-[#101828] xl:block">
                        {profile.restaurant_name}
                      </span>
                      <ChevronDown className="h-3.5 w-3.5 text-[#667085]" />
                    </button>

                    {accountMenuOpen && (
                      <div
                        className="absolute right-0 z-40 mt-2 w-52 rounded-xl border border-[#E4E7EC] bg-white py-1.5 shadow-elevated"
                        role="menu"
                      >
                        <div className="border-b border-[#E4E7EC] px-3.5 py-2">
                          <p className="truncate text-xs font-bold text-[#101828]">
                            {profile.restaurant_name}
                          </p>
                          <p className="truncate text-[11px] text-[#667085]">{profile.email}</p>
                          {profile.is_demo && (
                            <Badge variant="orange" className="mt-1">
                              Demo Partner
                            </Badge>
                          )}
                        </div>
                        <Link
                          to="/restaurant/profile"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block px-3.5 py-2 text-xs font-medium text-[#101828] hover:bg-zinc-50"
                        >
                          Restaurant Profile
                        </Link>
                        <Link
                          to="/restaurant/settings"
                          onClick={() => setAccountMenuOpen(false)}
                          className="block px-3.5 py-2 text-xs font-medium text-[#101828] hover:bg-zinc-50"
                        >
                          Kitchen Settings
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="block w-full px-3.5 py-2 text-left text-xs font-semibold text-[#DC2626] hover:bg-red-50"
                        >
                          Logout
                        </button>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
