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
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-8">
        
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-4"
        >
          <div
            className="flex h-10 w-10 items-center justify-center rounded-full"
            style={{
              background: "var(--primary)",
            }}
          >
            <Leaf className="h-5 w-5 text-white" />
          </div>

          <div>
            <p
              className="text-xs font-medium uppercase tracking-[0.15em]"
              style={{
                color: "#C9A227",
              }}
            >
              Monasterio Khabsz
            </p>

            <h1
              className="text-xl leading-none"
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
        <div className="flex items-center gap-3">
          <Link
            href="/consultar"
            className="admin-btn-secondary flex items-center gap-2 px-4 py-2 text-sm"
          >
            <Search size={16} />
            Consultar código
          </Link>
          {showAdmin && (
            <Link
              href="/admin"
              className="admin-btn-secondary flex items-center gap-2 px-4 py-2 text-sm"
            >
              <LayoutDashboard size={16} />
              Panel Admin
            </Link>
          )}
          <Link
            href="/"
            className="admin-btn-primary flex items-center gap-2 px-4 py-2 text-sm"
          >
            <Home size={16} />
            Inicio
          </Link>
        </div>
      </div>
    </header>
  );
}