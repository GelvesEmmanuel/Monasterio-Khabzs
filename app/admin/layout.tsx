import Link from "next/link";
import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { requireAdminSession } from "@/lib/admin-session";

import {
  BookOpen,
  CircleHelp,
  House,
  Leaf,
  List,
  MessageCircle,
  Tag,
  ChartColumn,
} from "lucide-react";

type AdminLayoutProps = {
  children: React.ReactNode;
};

const adminLinks = [
  {
    href: "/admin",
    label: "Inicio",
    icon: House,
  },
  {
    href: "/admin/categorias",
    label: "Categorías",
    icon: Tag,
  },
  {
    href: "/admin/preguntas",
    label: "Preguntas",
    icon: CircleHelp,
  },
  {
    href: "/admin/opciones",
    label: "Opciones",
    icon: List,
  },
  {
    href: "/admin/planes",
    label: "Planes Espirituales",
    icon: BookOpen,
  },
  {
    href: "/admin/metricas",
    label: "Métricas",
    icon: ChartColumn,
  },
];

export default async function AdminLayout({
  children,
}: AdminLayoutProps) {
  await requireAdminSession();

  return (
    <div className="admin-shell min-h-screen">
      <header
        className="border-b"
        style={{
          borderColor: "var(--border)",
          background: "var(--surface)",
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 items-center justify-center rounded-full"
              style={{
                backgroundColor: "var(--primary)",
              }}
            >
              <Leaf className="h-5 w-5 text-white" />
            </div>

            <div>
              <p
                className="text-xs font-semibold tracking-[0.2em]"
                style={{ color: "#C9A227" }}
              >
                KHABSZ
              </p>

              <h1
                className="text-lg leading-none"
                style={{
                  fontFamily: "var(--font-serif)",
                }}
              >
                Acompañamiento
              </h1>
            </div>
          </div>

          {/* Navegación */}
          <nav className="flex items-center gap-2">
            {adminLinks.map((link) => {
              const Icon = link.icon;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className="admin-btn-secondary flex items-center gap-2 px-4 py-2 text-sm"
                >
                  <Icon size={16} />
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Acciones */}
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="admin-btn-primary flex items-center gap-2 px-4 py-2 text-sm font-medium"
            >
              <MessageCircle size={16} />
              Ir al chat
            </Link>

            <AdminLogoutButton />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-6 py-10">
        {children}
      </main>
    </div>
  );
}