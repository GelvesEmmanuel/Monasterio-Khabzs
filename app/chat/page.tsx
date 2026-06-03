import { ChatClient } from "./ui-chat-client";
import Navbar from "@/components/navbar/navbar";

export default function ChatPage() {
  return (
    <>
      <Navbar />

      <section
        className="min-h-screen px-4 py-6"
        style={{ background: "var(--background)" }}
      >
        <div className="chat-container flex flex-col gap-6">
          <div className="chat-card p-6 text-center">
            <p
              className="text-xs font-medium uppercase tracking-widest"
              style={{ color: "var(--muted-foreground)" }}
            >
              Acompañamiento espiritual
            </p>

            <h1
              className="mt-2 text-3xl font-semibold"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--foreground)",
              }}
            >
              Conversación
            </h1>

            <p
              className="mt-1 text-sm"
              style={{ color: "var(--muted-foreground)" }}
            >
              Responde las preguntas con sinceridad para recibir una guía
              personalizada.
            </p>
          </div>

          <ChatClient />
        </div>
      </section>
    </>
  );
}