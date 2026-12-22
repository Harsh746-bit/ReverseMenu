import { useState, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Menu, UtensilsCrossed, X } from "lucide-react";
import { Avatar, Badge } from "@/components/DataDisplay";
import { Button } from "@/components/Button";
import { useAuth } from "@/hooks/useAuth";
import { SwitchDemoRoleButton } from "@/shared/DemoPortal";
import { cn } from "@/utils/cn";

export interface NavItem {
  label: string;
  to: string;
  icon: ReactNode;
  badge?: string;
}

export function Navbar({
  onMenuToggle,
  title,
}: {
  onMenuToggle?: () => void;
  title?: string;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E5E7EB] bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        {onMenuToggle && (
          <button
            type="button"
            onClick={onMenuToggle}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E7EB] text-[#18181B] lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}
        <Link to="/" className="flex items-center gap-2.5 lg:hidden">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FC8019] text-white">
            <UtensilsCrossed className="h-4 w-4" />
          </span>
          <span className="text-base font-bold tracking-tight text-[#18181B]">ReverseMenu</span>
        </Link>
        {title && <h1 className="hidden text-lg font-bold text-[#18181B] lg:block">{title}</h1>}
      </div>

      {user && (
        <div className="flex items-center gap-3">
          <SwitchDemoRoleButton className="hidden sm:inline-flex" />
          <Badge variant="orange" className="hidden sm:inline-flex">
            {user.role}
          </Badge>
          <div className="hidden items-center gap-2.5 sm:flex">
            <Avatar name={user.full_name} size="sm" />
            <div className="text-right">
              <p className="text-sm font-semibold leading-tight text-[#18181B]">{user.full_name}</p>
              <p className="text-xs text-[#71717A]">{user.email}</p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            isLoading={loggingOut}
            leftIcon={<LogOut className="h-4 w-4" />}
          >
            <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      )}
    </header>
  );
}

export function Sidebar({
  items,
  roleLabel,
}: {
  items: NavItem[];
  roleLabel: string;
}) {
  const location = useLocation();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E5E7EB] bg-white lg:flex">
      <div className="flex h-16 items-center gap-2.5 border-b border-[#E5E7EB] px-5">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FC8019] text-white shadow-sm">
            <UtensilsCrossed className="h-5 w-5" />
          </span>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-[#18181B]">
              ReverseMenu
            </span>
            <span className="block text-[11px] font-medium text-[#71717A]">{roleLabel}</span>
          </div>
        </Link>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Dashboard navigation">
        {items.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <Link
              key={item.to + item.label}
              to={item.to}
              className={cn(
                "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#FFF3E8] text-[#E9680C] font-semibold"
                  : "text-[#71717A] hover:bg-zinc-100 hover:text-[#18181B]"
              )}
            >
              <span className="flex items-center gap-3">
                {item.icon}
                <span>{item.label}</span>
              </span>
              {item.badge && <Badge variant="neutral">{item.badge}</Badge>}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-[#E5E7EB] p-4">
        <p className="text-xs font-medium text-[#71717A]">ReverseMenu Campus Marketplace</p>
        <p className="mt-0.5 text-[11px] text-[#71717A]">Swiggy Food for Thought 2.0 Prototype</p>
      </div>
    </aside>
  );
}

export function MobileNavigation({
  isOpen,
  onClose,
  items,
  roleLabel,
}: {
  isOpen: boolean;
  onClose: () => void;
  items: NavItem[];
  roleLabel: string;
}) {
  const location = useLocation();
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/40" onClick={onClose} />
      <div className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-white shadow-elevated">
        <div className="flex h-16 items-center justify-between border-b border-[#E5E7EB] px-4">
          <div>
            <span className="text-base font-extrabold text-[#18181B]">ReverseMenu</span>
            <span className="block text-xs text-[#71717A]">{roleLabel}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-[#71717A] hover:bg-zinc-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {items.map((item) => {
            const isActive = location.pathname === item.to;
            return (
              <Link
                key={item.to + item.label}
                to={item.to}
                onClick={onClose}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium",
                  isActive ? "bg-[#FFF3E8] text-[#E9680C] font-semibold" : "text-[#71717A]"
                )}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.badge && <Badge variant="neutral">{item.badge}</Badge>}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

export function DashboardLayout({
  title,
  roleLabel,
  navItems,
  children,
}: {
  title: string;
  roleLabel: string;
  navItems: NavItem[];
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#F8F9FB]">
      <Sidebar items={navItems} roleLabel={roleLabel} />
      <MobileNavigation
        isOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        items={navItems}
        roleLabel={roleLabel}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <Navbar title={title} onMenuToggle={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">{children}</main>
      </div>
    </div>
  );
}
