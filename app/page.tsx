import Link from "next/link";
import Navbar from "@/components/navbar/navbar";
import {
  MessageCircle,
  Leaf,
  Star,
  ArrowRight,
} from "lucide-react";

export default function Home() {
  return (

    <> 
    <Navbar />
    <main
      className="flex min-h-screen items-center justify-center px-4 py-8 sm:px-6 sm:py-12"
      style={{ background: "var(--background)" }}
    >
        <div className="absolute right-8 top-8">
    
  </div>

      <section
        className="w-full max-w-3xl rounded-3xl border p-5 text-center shadow-sm sm:rounded-[32px] sm:p-8 lg:p-11"
        style={{
          background: "var(--surface)",
          borderColor: "var(--border)",
        }}
      >
        {/* Icono principal */}
        <div className="mb-8 flex justify-center">
          <div className="relative">
            <div
              className="absolute inset-0 scale-125 rounded-full border border-dashed opacity-30"
              style={{ borderColor: "#C9A227" }}
            />

            <div
              className="relative flex h-20 w-20 items-center justify-center rounded-3xl"
              style={{
                background:
                  "linear-gradient(135deg, var(--primary-dark), var(--primary))",
              }}
            >
              <MessageCircle className="h-9 w-9 text-white" />
            </div>
          </div>
        </div>

        {/* Subtítulo */}
        <p
          className="mb-6 text-xs font-medium uppercase tracking-[0.25em]"
          style={{ color: "#C9A227" }}
        >
          Asistente de Recomendación de Planes
        </p>

        {/* Título */}
        <h1
          className="mx-auto max-w-2xl text-3xl leading-tight sm:text-5xl"
          style={{
            fontFamily: "var(--font-serif)",
            color: "var(--primary-dark)",
          }}
        >
          Un punto de partida
          <br />
          para tu bienestar
        </h1>

        {/* Descripción */}
        <p
          className="mx-auto mt-6 max-w-xl text-base leading-relaxed sm:mt-8 sm:text-lg"
          style={{ color: "var(--text-secondary)" }}
        >
          Completa una breve evaluación de auto-observación para conocer qué dimensión de tu vida espiritual requiere mayor atención hoy y obtener una propuesta de prácticas y consejos pensados para acompañarte sin imposiciones
        </p>

        {/* Botones */}
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <Link
            href="/chat"
            className="admin-btn-primary flex items-center gap-2 px-6 py-3"
          >
            Iniciar conversación
            <ArrowRight size={18} />
          </Link>

          
        </div>

        {/* Características */}
        <div className="mt-10 flex justify-center gap-6 sm:mt-12 sm:gap-10">
          <div className="flex flex-col items-center">
            <div className="mb-2 rounded-full bg-muted p-3">
              <Leaf size={18} />
            </div>

            <span
              className="text-xs sm:text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Confidencial
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="mb-2 rounded-full bg-muted p-3">
              <Star size={18} />
            </div>

            <span
              className="text-xs sm:text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Espiritual
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="mb-2 rounded-full bg-muted p-3">
              <MessageCircle size={18} />
            </div>

            <span
              className="text-xs sm:text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Cercano
            </span>
          </div>
        </div>
      </section>
    </main>
     </>
  );
}