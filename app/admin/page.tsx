import Link from "next/link";
import {
  Tag,
  CircleHelp,
  List,
  BookOpen,
  ChartColumn,
} from "lucide-react";

const sections = [
  {
    name: "Categorías",
    description:
      "Organiza las áreas del acompañamiento espiritual por temáticas y caminos de crecimiento.",
    href: "/admin/categorias",
    icon: Tag,
    color: "emerald",
  },
  {
    name: "Preguntas",
    description:
      "Gestiona las preguntas guía que orientan la reflexión y el discernimiento espiritual.",
    href: "/admin/preguntas",
    icon: CircleHelp,
    color: "emerald",
  },
  {
    name: "Opciones",
    description:
      "Configura las respuestas y alternativas que ofrece el sistema de acompañamiento.",
    href: "/admin/opciones",
    icon: List,
    color: "emerald",
  },
  {
    name: "Planes Espirituales",
    description:
      "Diseña y administra los planes personalizados de crecimiento y acompañamiento espiritual.",
    href: "/admin/planes",
    icon: BookOpen,
    color: "amber",
  },
  {
    name: "Métricas",
    description:
      "Analiza la alineación de las recomendaciones y el seguimiento del rendimiento del sistema.",
    href: "/admin/metricas",
    icon: ChartColumn,
    color: "emerald",
  },
];

export default function AdminHomePage() {
  return (
    <section className="space-y-8">
      <div className="admin-card p-5 sm:p-8">
        <p className="text-sm" style={{ color: "var(--gold)" }}>
          PANEL ADMINISTRATIVO
        </p>
        <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Bienvenido al Sistema de
        Acompañamiento Espiritual</h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
          Desde aquí puedes gestionar todos los elementos del proceso de acompañamiento. Cada módulo está diseñado para facilitar una experiencia espiritual auténtica y cercana.
        </p>
      </div>
      
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {sections.map((section) => (
          <Link
            key={section.name}
            href={section.href}
            className="admin-card p-6 transition hover:-translate-y-0.5"
          >
             <div className="mb-6 flex items-center justify-between">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <section.icon className="h-5 w-5" />
          </div>
        </div>

        <h2 className="mb-3 text-3xl font-serif">
          {section.name}
        </h2>

        <p
          className="text-base leading-relaxed"
          style={{ color: "var(--text-secondary)" }}
        >
          {section.description}
        </p>

        <div
          className="mt-6 h-1 w-10 rounded-full"
          style={{
            backgroundColor:
              section.color === "amber"
                ? "#C9A227"
                : "var(--primary)",
          }}
        />
          </Link>
        ))}
      </div>
    </section>
  );
}
