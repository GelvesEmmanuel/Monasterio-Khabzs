import { ChatClient } from "./ui-chat-client";
import Navbar from "@/components/navbar/navbar";
import BackgroundMusic from '../../components/music/BackgroundMusic';

export default function ChatPage() {
  return (
    <>
      <Navbar />

      <section
        className="min-h-screen px-6 py-8"
        style={{ background: "var(--background)" }}
      >
        <div className="chat-container flex flex-col gap-8">
          <div
            className="text-center"
            style={{ padding: "2rem 2.5rem" }}
          >
            <p
              className="text-xs font-medium uppercase tracking-widest"
              style={{ color: "var(--muted-foreground)" }}
            >
              Acompañamiento espiritual
            </p>

            <h1
              className="mt-3 text-3xl font-semibold"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--foreground)",
              }}
            >
              Conversación
            </h1>

            <p
              className="mt-2 text-sm leading-relaxed"
              style={{ color: "var(--muted-foreground)", maxWidth: "32rem", margin: "0 auto" }}
            >
              Responde las preguntas con sinceridad para recibir una guía
              personalizada.
            </p>
          </div>
          {/* Componente de música de ambiente de fondo */}
      <BackgroundMusic />

          <ChatClient />
        </div>
      </section>
    </>
  );
}