import { useEffect, useState } from "react";
import { Outlet, useNavigate, NavLink } from "react-router-dom";
import { useAuth } from "@/modules/auth/hooks/useAuth";
import {
  LayoutDashboard,
  Users,
  Store,
  Database,
  Settings,
  LogOut,
  Shield,
  Activity,
  Menu,
  X,
} from "lucide-react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useIsMobile } from "@/shared/hooks/use-mobile";
import logoHeader from "@/assets/anoto-logo-header.avif";

const navItems = [
  { title: "Dashboard", url: "/superadmin", icon: LayoutDashboard, end: true },
  { title: "Lojas", url: "/superadmin/stores", icon: Store },
  { title: "Usuários", url: "/superadmin/users", icon: Users },
  { title: "Uso de Dados", url: "/superadmin/usage", icon: Database },
  { title: "Atividade", url: "/superadmin/activity", icon: Activity },
  { title: "Configurações", url: "/superadmin/settings", icon: Settings },
];

function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <nav className="flex-1 p-3 space-y-1">
      {navItems.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.url}
            to={item.url}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground"
                  : "text-sidebar-foreground-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"
              )
            }
          >
            <Icon className="w-4 h-4" />
            {item.title}
          </NavLink>
        );
      })}
    </nav>
  );
}

export default function SuperAdminLayout() {
  const { isSuperAdmin, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    if (!loading && !isSuperAdmin) {
      toast.error("Acesso negado. Você não tem permissão de super admin.");
      navigate("/");
    }
  }, [isSuperAdmin, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isSuperAdmin) {
    return null;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };

  // Mobile layout
  if (isMobile) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        {/* Mobile top bar */}
        <header className="sticky top-0 z-50 flex items-center justify-between px-4 h-14 bg-sidebar text-sidebar-foreground border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <img src={logoHeader} alt="Anoto" className="h-6 w-auto" />
            <div className="flex items-center gap-1">
              <Shield className="w-3.5 h-3.5" />
              <span className="text-[10px] font-semibold uppercase tracking-wide">Admin</span>
            </div>
          </div>
          <button onClick={() => setDrawerOpen(!drawerOpen)} className="p-2 rounded-lg hover:bg-sidebar-hover">
            {drawerOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {/* Mobile drawer overlay */}
        {drawerOpen && (
          <>
            <div className="fixed inset-0 z-40 bg-black/50" onClick={() => setDrawerOpen(false)} />
            <div className="fixed top-14 left-0 right-0 z-50 bg-sidebar text-sidebar-foreground border-b border-sidebar-border rounded-b-2xl shadow-xl max-h-[70vh] overflow-y-auto">
              <SidebarNav onNavigate={() => setDrawerOpen(false)} />
              <div className="p-3 border-t border-sidebar-border">
                <Button
                  variant="ghost"
                  className="w-full justify-start text-sidebar-foreground-muted hover:text-sidebar-foreground hover:bg-sidebar-hover"
                  onClick={() => { setDrawerOpen(false); handleSignOut(); }}
                >
                  <LogOut className="w-4 h-4 mr-3" />
                  Sair
                </Button>
              </div>
            </div>
          </>
        )}

        {/* Main Content */}
        <main className="flex-1 overflow-auto p-4">
          <Outlet />
        </main>
      </div>
    );
  }

  // Desktop layout
  return (
    <div className="min-h-screen flex bg-background">
      <aside className="w-64 bg-sidebar text-sidebar-foreground flex flex-col border-r border-sidebar-border">
        {/* Header with Logo */}
        <div className="p-4 border-b border-sidebar-border">
          <div className="flex items-center gap-3">
            <img src={logoHeader} alt="Anoto" className="h-8 w-auto" />
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              <span className="text-xs font-semibold uppercase tracking-wide">Admin</span>
            </div>
          </div>
        </div>

        <SidebarNav />

        {/* Footer */}
        <div className="p-3 border-t border-sidebar-border">
          <Button
            variant="ghost"
            className="w-full justify-start text-sidebar-foreground-muted hover:text-sidebar-foreground hover:bg-sidebar-hover"
            onClick={handleSignOut}
          >
            <LogOut className="w-4 h-4 mr-3" />
            Sair
          </Button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <Outlet />
      </main>
    </div>
  );
}
