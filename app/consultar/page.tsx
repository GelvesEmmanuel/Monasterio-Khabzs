import Navbar from "@/components/navbar/navbar";
import { RecommendationLookup } from "./recommendation-lookup";

export default function ConsultarRecomendacionPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen px-4 py-8 sm:px-6 sm:py-12" style={{ background: "var(--background)" }}>
        <section className="mx-auto w-full max-w-3xl space-y-6 sm:space-y-8">
          <header className="text-center">
            <p className="text-xs font-medium uppercase tracking-widest" style={{ color: "var(--muted-foreground)" }}>
              Consulta de recomendaciones
            </p>
            <h1 className="mt-3 text-2xl font-semibold sm:text-3xl" style={{ fontFamily: "var(--font-display)", color: "var(--foreground)", textWrap: "balance" }}>
              Recupera tu guía espiritual
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
              Ingresa el código que recibiste al finalizar el cuestionario.
            </p>
          </header>
          <RecommendationLookup />
        </section>
      </main>
    </>
  );
}
