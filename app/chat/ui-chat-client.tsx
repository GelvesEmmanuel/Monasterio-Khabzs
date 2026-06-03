"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { Leaf, MessageSquareMore, Send } from "lucide-react";

type ChatOption = {
  id: number;
  text: string;
  weight: number;
  category: { id: number; name: string };
};

type ChatQuestion = {
  id: number;
  text: string;
  order: number;
  options: ChatOption[];
};

type FinishResult = {
  code: string;
  category: { id: number; name: string };
  plan: { id: number; title: string; description: string | null; pdfUrl: string };
  scores: Record<string, number>;
  aiFeedback?: string;
};

type Message = {
  id: string;
  role: "assistant" | "user";
  text: string;
};

function getScoreColor(index: number): string {
  const colors = ["#1D4339", "#7A9E8E", "#C9A84C", "#4A7B6A", "#B5C9C0"];
  return colors[index % colors.length];
}

function TypingIndicator() {
  return (
    <div className="flex items-center gap-1.5 px-5 py-4 rounded-2xl" style={{ background: "var(--beige)", border: "1px solid var(--border)" }}>
      <div className="chat-typing-dot" />
      <div className="chat-typing-dot" />
      <div className="chat-typing-dot" />
    </div>
  );
}

export function ChatClient() {
  const [sessionId, setSessionId] = useState<string | null>(null);
  
  const [inputMessage, setInputMessage] = useState("");
  const [questions, setQuestions] = useState<ChatQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [result, setResult] = useState<FinishResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hola, soy tu guía espiritual. Para comenzar, dime tu nombre.",
    },
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typing]);

  const currentQuestion = useMemo(() => questions[currentIndex] ?? null, [questions, currentIndex]);

  function pushAssistantMessage(text: string) {
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "assistant", text }]);
  }

  function pushUserMessage(text: string) {
    setMessages((prev) => [...prev, { id: crypto.randomUUID(), role: "user", text }]);
  }

  async function fetchQuestions() {
    const response = await fetch("/api/chat/preguntas", { cache: "no-store" });
    if (!response.ok) throw new Error("No fue posible cargar las preguntas");
    return (await response.json()) as ChatQuestion[];
  }

  async function startSession() {
    setError(null);
    const normalizedName = inputMessage.trim();
    if (!normalizedName) {
      setError("Escribe tu nombre para iniciar");
      return;
    }

    setLoading(true);

    try {
      pushUserMessage(normalizedName);

      const startResponse = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: normalizedName }),
      });

      if (!startResponse.ok) {
        const body = (await startResponse.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "No fue posible iniciar la sesión");
      }

      const startData = (await startResponse.json()) as { sessionId: string; userName: string };
      const loadedQuestions = await fetchQuestions();

      setSessionId(startData.sessionId);
      setQuestions(loadedQuestions);
      setCurrentIndex(0);
      setInputMessage("");

      if (loadedQuestions.length === 0) {
        pushAssistantMessage("No hay preguntas disponibles en este momento.");
      } else {
        setTyping(true);
        await new Promise((r) => setTimeout(r, 800));
        setTyping(false);
        pushAssistantMessage(`Gracias ${startData.userName}. Empecemos con la primera pregunta.`);
      }
    } catch (startError) {
      const message = startError instanceof Error ? startError.message : "No fue posible iniciar la sesión";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function selectOption(option: ChatOption) {
    if (!sessionId || !currentQuestion) return;

    setLoading(true);
    setError(null);

    try {
      pushUserMessage(option.text);

      const response = await fetch("/api/chat/response", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, optionId: option.id }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "No fue posible guardar la respuesta");
      }

      const isLastQuestion = currentIndex + 1 >= questions.length;

      if (!isLastQuestion) {
        setTyping(true);
        await new Promise((r) => setTimeout(r, 1000));
        setTyping(false);
        setCurrentIndex((prev) => prev + 1);
        pushAssistantMessage("Gracias. Continuemos con la siguiente pregunta.");
        return;
      }

      setTyping(true);
      await new Promise((r) => setTimeout(r, 1200));
      setTyping(false);

      const finishResponse = await fetch("/api/chat/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      if (!finishResponse.ok) {
        const body = (await finishResponse.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "No fue posible finalizar el cuestionario");
      }

      const finishData = (await finishResponse.json()) as FinishResult;
      setResult(finishData);
      pushAssistantMessage(finishData.aiFeedback ?? "He analizado tus respuestas. Aquí tienes tu guía espiritual personalizada.");
    } catch (selectError) {
      const message = selectError instanceof Error ? selectError.message : "No fue posible guardar la respuesta";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  function sendMessage() {
    if (loading) return;
    if (!sessionId) {
      startSession();
    }
  }

  const canStart = !sessionId;
  const answeredCount = Math.min(currentIndex, questions.length);
  const totalQuestions = questions.length;
  const hasProgress = sessionId && !result && totalQuestions > 0;
  const scores = result
    ? Object.entries(result.scores).sort(([, a], [, b]) => b - a)
    : [];
  const maxScore = scores.length > 0 ? Math.max(...scores.map(([, s]) => s)) : 1;

  return (
    <div className="flex max-w-xl mx-auto flex-col overflow-hidden rounded-3xl shadow-2xl" style={{ background: "var(--cream)" }}>
      {/* Header */}
      <div className="px-5 py-4 flex items-center justify-between" style={{ background: "var(--primary)" }}>
        <div className="flex items-center gap-3">
          <Leaf className="h-7 w-7 text-white" />
          <div>
            <p className="text-base font-semibold text-white">Guía Espiritual</p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.8)" }}>Monasterio Khabsz</p>
          </div>
          <div className="flex items-center gap-1.5 ml-1">
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: "var(--success)" }} />
            <span className="text-xs" style={{ color: "rgba(255,255,255,0.9)" }}>Disponible ahora</span>
          </div>
        </div>
        <MessageSquareMore className="h-6 w-6 text-white" />
      </div>

      {/* Progress bar */}
      {hasProgress ? (
        <div className="px-5 pt-3 pb-1" style={{ background: "var(--cream)" }}>
          <div className="flex items-center gap-3">
            <div className="chat-progress-bar flex-1">
              <div className="chat-progress-fill" style={{ width: `${(answeredCount / totalQuestions) * 100}%` }} />
            </div>
            <span className="text-xs font-medium whitespace-nowrap" style={{ color: "var(--muted-foreground)" }}>
              {answeredCount}/{totalQuestions}
            </span>
          </div>
        </div>
      ) : null}

      {/* Chat messages */}
      <div className="flex flex-col gap-4 overflow-y-auto px-5 py-6" style={{ minHeight: 0, maxHeight: "60vh", background: "var(--cream)" }}>
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
          >
            {message.role === "assistant" ? (
              <Leaf className="h-7 w-7 mt-0.5 shrink-0" style={{ color: "#2D6A4F" }} />
            ) : null}
            <div
              className="px-5 py-4 rounded-2xl max-w-[80%]"
              style={
                message.role === "assistant"
                  ? { background: "var(--beige)", border: "1px solid var(--border)" }
                  : { background: "var(--primary)", color: "var(--cream)" }
              }
            >
              <p className="text-sm leading-relaxed" style={{ color: message.role === "user" ? "var(--cream)" : "var(--foreground)" }}>
                {message.text}
              </p>
            </div>
          </div>
        ))}

        {typing ? (
          <div className="flex gap-3 justify-start">
            <Leaf className="h-7 w-7 mt-0.5 shrink-0" style={{ color: "#2D6A4F" }} />
            <TypingIndicator />
          </div>
        ) : null}

        {/* Question options */}
        {currentQuestion && !result ? (
          <div className="space-y-2 mt-2" style={{ marginLeft: "2.5rem" }}>
            <p className="text-sm font-semibold" style={{ fontFamily: "var(--font-display)", color: "var(--primary)" }}>
              {currentQuestion.text}
            </p>
            <div className="grid gap-2">
              {currentQuestion.options.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  disabled={loading}
                  onClick={() => selectOption(option)}
                  className="text-sm text-left px-4 py-3 rounded-xl transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-default"
                  style={{
                    background: "var(--cream)",
                    border: "1px solid var(--border)",
                    color: "var(--foreground)",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.borderColor = "var(--sage)";
                    e.currentTarget.style.background = "var(--secondary)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "var(--border)";
                    e.currentTarget.style.background = "var(--cream)";
                  }}
                >
                  {option.text}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {/* Result card */}
        {result ? (
          <div className="space-y-4 p-5 rounded-2xl" style={{ marginLeft: "2.5rem", background: "linear-gradient(135deg, var(--cream) 0%, var(--beige) 100%)", border: "1px solid var(--border)" }}>
            <div className="text-center">
              <p className="text-xs font-medium uppercase tracking-widest" style={{ color: "var(--muted-foreground)" }}>
                Tu guía espiritual
              </p>
              <h2 className="mt-1 text-2xl font-semibold" style={{ fontFamily: "var(--font-display)", color: "var(--foreground)" }}>
                {result.category.name}
              </h2>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                Plan recomendado: {result.plan.title}
              </h3>
              {result.plan.description ? (
                <p className="text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                  {result.plan.description}
                </p>
              ) : null}
              <a
                href={result.plan.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block text-center px-5 py-2.5 text-sm font-medium rounded-full transition-all"
                style={{ background: "var(--primary)", color: "var(--cream)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 85%, white)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "var(--primary)"; }}
              >
                Ver plan completo
              </a>
            </div>

            <div className="rounded-xl p-4 text-center" style={{ border: "1px solid var(--border)", background: "var(--beige)" }}>
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted-foreground)" }}>
                Código de consulta
              </p>
              <p className="mt-1 text-lg font-bold tracking-wider" style={{ color: "var(--primary)", fontFamily: "var(--font-display)" }}>
                {result.code}
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--muted-foreground)" }}>
                Guarda este código para consultar tu recomendación después.
              </p>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted-foreground)" }}>
                Puntajes por categoría
              </p>
              {scores.map(([name, score], index) => {
                const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
                return (
                  <div key={name} className="space-y-0.5">
                    <div className="flex items-center justify-between text-xs">
                      <span style={{ color: "var(--foreground)" }}>{name}</span>
                      <span style={{ color: "var(--muted-foreground)" }}>{score}</span>
                    </div>
                    <div className="chat-score-bar">
                      <div className="chat-score-fill" style={{ width: `${pct}%`, background: getScoreColor(index) }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        <div ref={messagesEndRef} />
      </div>

      {/* Bottom input */}
      <div className="px-5 py-5" style={{ borderTop: "1px solid var(--border)", background: "var(--cream)" }}>
        {canStart ? (
          <div className="relative rounded-xl shadow-sm">
            <input
              className="w-full p-4 pr-14 text-sm rounded-xl border outline-none transition-all"
              style={{
                borderColor: "var(--border)",
                background: "#fff",
                color: "var(--foreground)",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(29, 67, 57, 0.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "none"; }}
              placeholder="Escribe tu nombre para iniciar..."
              value={inputMessage}
              onChange={(event) => setInputMessage(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && sendMessage()}
            />
            <button
              type="button"
              disabled={loading}
              onClick={sendMessage}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-1.5 rounded-full transition-colors disabled:opacity-50"
              style={{ color: "var(--muted-foreground)" }}
              onMouseEnter={(e) => { e.currentTarget.style.background = "var(--secondary)"; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <p className="text-center text-sm" style={{ color: "var(--muted-foreground)" }}>
            {result
              ? "Cuestionario finalizado. Gracias por tu participación."
              : "Selecciona una opción para continuar."}
          </p>
        )}

        {error ? (
          <p className="mt-2 text-center text-sm" style={{ color: "var(--destructive)" }}>
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
