
"use client";

import { useState } from "react";
import { ArrowRight, CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { ChatClient } from "./ui-chat-client";
import Navbar from "@/components/navbar/navbar";
import BackgroundMusic from "../../components/music/BackgroundMusic";

export default function ChatPage() {
  const [hasConsent, setHasConsent] = useState(false);

  const handleConsent = () => {
    setHasConsent(true);
  };

  if (!hasConsent) {
    return (
      <>
        <Navbar />

        <section
          className="min-h-[calc(100dvh-4rem)] px-3 py-6 sm:px-4 sm:py-8"
          style={{ background: "var(--background)" }}
        >
          <div
            className="mx-auto max-w-4xl rounded-3xl border p-4 sm:rounded-[32px] sm:p-6 md:p-8"
            style={{
              background: "var(--surface)",
              borderColor: "var(--border)",
            }}
          >
            <div className="mb-6 flex flex-col items-center justify-center gap-3 text-center sm:flex-row">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{ background: "var(--secondary)" }}
              >
                <ShieldCheck
                  className="h-6 w-6"
                  style={{ color: "var(--primary)" }}
                />
              </div>

              <div>
                <p
                  className="text-xs font-medium uppercase tracking-[0.25em]"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  Aviso de privacidad
                </p>

                <h1
                  className="mt-1 text-2xl font-semibold sm:text-3xl"
                  style={{
                    fontFamily: "var(--font-display)",
                    color: "var(--foreground)",
                  }}
                >
                  Antes de iniciar la conversación
                </h1>
              </div>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <div
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  background: "var(--cream)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="mb-3 flex items-center gap-2">
                  <Lock
                    className="h-5 w-5"
                    style={{ color: "var(--primary)" }}
                  />
                  <h2
                    className="text-base font-semibold"
                    style={{ color: "var(--foreground)" }}
                  >
                    Tratamiento de datos
                  </h2>
                </div>

                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  El sistema recopila respuestas relacionadas con la espiritualidad para generar recomendaciones personalizadas y ofrecer una orientación coherente con tus intereses y necesidades.
                </p>
              </div>

              <div
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  background: "var(--cream)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="mb-3 flex items-center gap-2">
                  <CheckCircle2
                    className="h-5 w-5"
                    style={{ color: "var(--primary)" }}
                  />
                  <h2
                    className="text-base font-semibold"
                    style={{ color: "var(--foreground)" }}
                  >
                    Voluntariedad
                  </h2>
                </div>

                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  Tu participación es voluntaria y las respuestas relacionadas con datos sensibles son opcionales. Puedes decidir responder solo lo que desees y no compartir información que no quieras revelar.
                </p>
              </div>
            </div>

            <div
              className="mt-6 rounded-2xl border p-4 sm:p-5"
              style={{
                background: "var(--beige)",
                borderColor: "var(--border)",
              }}
            >
              <h2
                className="text-base font-semibold"
                style={{ color: "var(--foreground)" }}
              >
                Privacidad y confidencialidad
              </h2>

              <ul
                className="mt-3 space-y-2 text-sm leading-relaxed"
                style={{ color: "var(--muted-foreground)" }}
              >
                <li>
                  • Solo se utilizarán las respuestas necesarias para identificar intereses, necesidades y generar una recomendación.
                </li>
                <li>
                  • La información se maneja con respeto, discreción y sin fines ajenos al acompañamiento espiritual solicitado.
                </li>
                <li>
                  • Puedes utilizar un nombre real o un seudónimo, según tu preferencia.
                </li>
              </ul>
            </div>

            <div
              className="mt-6 rounded-2xl border p-4 sm:p-5"
              style={{
                background: "var(--secondary)",
                borderColor: "var(--border)",
              }}
            >
              <p
                className="text-sm leading-relaxed"
                style={{ color: "var(--foreground)" }}
              >
                Al continuar, confirmas que has leído esta información, que comprendes el uso de tus respuestas para generar una recomendación personalizada y que aceptas participar de manera voluntaria.
              </p>
            </div>

            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleConsent}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-medium transition-colors duration-150 sm:px-6"
                style={{
                  background: "var(--primary)",
                  color: "var(--cream)",
                }}
              >
                Confirmo y deseo continuar
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <Navbar />

      <section
        className="min-h-[calc(100dvh-4rem)] px-3 py-4 sm:px-4 sm:py-6"
        style={{ background: "var(--background)" }}
      >
        <div className="chat-container flex flex-col gap-4 sm:gap-6">
          <div
            className="text-center"
            style={{ padding: "1rem 1.5rem" }}
          >
            <h1
              className="mt-1 text-2xl font-semibold sm:mt-3 sm:text-3xl"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--foreground)",
              }}
            >
              Conversación
            </h1>

            <p
              className="mt-2 text-sm leading-relaxed"
              style={{
                color: "var(--muted-foreground)",
                maxWidth: "32rem",
                margin: "0 auto",
              }}
            >
              Responde las preguntas con sinceridad para recibir una guía personalizada y orientativa.
            </p>
          </div>

          <BackgroundMusic />

          <ChatClient />
        </div>
      </section>
    </>
  );
}
