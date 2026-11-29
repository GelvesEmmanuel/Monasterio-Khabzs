// components/layout/Navbar.tsx

import Link from "next/link";
import { Leaf, LayoutDashboard, Home, Search } from "lucide-react";

type NavbarProps = {
  showAdmin?: boolean;
};

export default function Navbar({
  showAdmin = true,
}: NavbarProps) {
  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-sm"
      style={{
        background: "var(--surface)",
        borderColor: "var(--border)",
      }}
    >
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-2 px-3 py-2 sm:px-6 lg:px-8">
        
        {/* Logo */}
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2 sm:gap-3"
        >
          <div
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full sm:h-10 sm:w-10"
            style={{
              background: "var(--primary)",
            }}
          >
            <Leaf className="h-5 w-5 text-white" />
          </div>

          <div className="min-w-0">
            <p
              className="text-[10px] font-medium uppercase tracking-[0.12em] sm:text-xs sm:tracking-[0.15em]"
              style={{
                color: "#C9A227",
              }}
            >
              Monasterio Khabsz
            </p>

            <h1
              className="hidden text-lg leading-tight lg:block xl:text-xl"
              style={{
                fontFamily: "var(--font-serif)",
                color: "var(--primary-dark)",
              }}
            >
              Asistente de Recomendación de Planes
            </h1>
          </div>
        </Link>

        {/* Acciones */}
        <nav aria-label="Navegación principal" className="flex shrink-0 items-center gap-1 sm:gap-2">
          <Link
            href="/consultar"
            aria-label="Consultar código"
            className="admin-btn-secondary flex min-h-10 items-center justify-center gap-2 px-2.5 py-2 text-xs sm:px-3 sm:text-sm lg:px-4"
          >
            <Search size={16} />
            <span className="hidden sm:inline">Consultar código</span>
          </Link>
          {showAdmin && (
            <Link
              href="/admin"
              prefetch={false}
              aria-label="Panel de administración"
              className="admin-btn-secondary flex min-h-10 items-center justify-center gap-2 px-2.5 py-2 text-xs sm:px-3 sm:text-sm lg:px-4"
            >
              <LayoutDashboard size={16} />
              <span className="hidden sm:inline">Panel Admin</span>
            </Link>
          )}
          <Link
            href="/"
            aria-label="Inicio"
            className="admin-btn-primary flex min-h-10 items-center justify-center gap-2 px-2.5 py-2 text-xs sm:px-3 sm:text-sm lg:px-4"
          >
            <Home size={16} />
            <span className="hidden sm:inline">Inicio</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}