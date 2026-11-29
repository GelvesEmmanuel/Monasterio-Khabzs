"use client";

import { useMemo, useState, useEffect } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { Leaf, MessageSquareMore, Send } from "lucide-react";
import type { CategoryCalculatedScore } from "@/features/recommendation/score-calculator";
import type { DecisionResult } from "@/features/recommendation/tiebreaker";

type ChatOption = {
  id: number;
  text: string;
  ordinalValue: number;
};

type ChatQuestion = {
  id: number;
  text: string;
  order: number;
  categoryId: number;
  weight: number;
  category: { id: number; name: string };
  options: ChatOption[];
};

type FinishResult = {
  recommendationId: string;
  code: string;
  category: { id: number; name: string };
  plan: { id: number; title: string; description: string | null; pdfUrl: string };
  secondaryPlan: { id: number; title: string; description: string | null; pdfUrl: string; categoryId: number } | null;
  decisionDetails: DecisionResult;
  scores: CategoryCalculatedScore[];
  aiFeedback?: string;
};

type Message = {
  id: string;
  role: "assistant" | "user";
  text: string;
  isTyping?: boolean;
};

type AlignmentChoice = "VERY_ALIGNED" | "SOMEWHAT_ALIGNED" | "LOW_ALIGNMENT" | "NOT_ALIGNED";

const alignmentOptions: Array<{
  choice: AlignmentChoice;
  score: number;
  label: string;
  description: string;
}> = [
  {
    choice: "VERY_ALIGNED",
    score: 4,
    label: "Muy acorde",
    description: "Refleja bien lo que estoy viviendo y me resulta útil",
  },
  {
    choice: "SOMEWHAT_ALIGNED",
    score: 3,
    label: "Algo acorde",
    description: "Tiene partes que encajan, aunque otras no tanto",
  },
  {
    choice: "LOW_ALIGNMENT",
    score: 2,
    label: "Poco acorde",
    description: "No conecta mucho con lo que necesito ahora",
  },
  {
    choice: "NOT_ALIGNED",
    score: 1,
    label: "Nada acorde",
    description: "No refleja mi situación actual",
  },
];

const messageVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
  exit: { opacity: 0, y: -12, transition: { duration: 0.15, ease: "easeIn" } },
};

const iconVariants: Variants = {
  hidden: { scale: 0.25, opacity: 0, filter: "blur(4px)" },
  visible: {
    scale: 1,
    opacity: 1,
    filter: "blur(0px)",
    transition: { type: "spring", duration: 0.3, bounce: 0 },
  },
};

const optionVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

const resultSectionVariants: Variants = {
  hidden: { opacity: 0, y: 12, filter: "blur(4px)" },
  visible: { opacity: 1, y: 0, filter: "blur(0px)" },
};

function getScoreColor(index: number): string {
  const colors = ["#1D4339", "#7A9E8E", "#C9A84C", "#4A7B6A", "#B5C9C0"];
  return colors[index % colors.length];
}

function TypewriterText({ text, speed = 25, onComplete }: {
  text: string;
  speed?: number;
  onComplete?: () => void;
}) {
  const [displayed, setDisplayed] = useState("");
  const [isTyping, setIsTyping] = useState(true);

  useEffect(() => {
    let index = 0;
    setDisplayed("");
    setIsTyping(true);

    const interval = setInterval(() => {
      index++;
      if (index <= text.length) {
        setDisplayed(text.slice(0, index));
      }
      if (index >= text.length) {
        clearInterval(interval);
        setIsTyping(false);
        onComplete?.();
      }
    }, speed);

    return () => clearInterval(interval);
  }, [text, speed]);

  return (
    <span>
      {displayed}
      {isTyping && <span className="typewriter-cursor" />}
    </span>
  );
}

function TypingIndicator() {
  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={messageVariants}
      className="flex items-center gap-1.5 px-5 py-4 rounded-2xl"
      style={{ background: "var(--beige)", border: "1px solid var(--border)" }}
    >
      {[0, 1, 2].map((i) => (
        <motion.span
          key={i}
          className="w-2 h-2 rounded-full"
          style={{ background: "var(--sage)" }}
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{
            duration: 1.2,
            repeat: Infinity,
            delay: i * 0.2,
            ease: "easeInOut",
          }}
        />
      ))}
    </motion.div>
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
  const [feedbackChoice, setFeedbackChoice] = useState<AlignmentChoice | null>(null);
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "Hola, soy tu guía espiritual. Este sistema hará algunas preguntas para identificar tus intereses y necesidades de orientación espiritual. Según tus respuestas, el motor analizará las categorías asociadas y generará una recomendación orientativa. Las recomendaciones no representan un diagnóstico ni una evaluación definitiva y Para empezar escribe un nombre o seudonimo si lo prefieres",
    },
  ]);
  const [lastScrolledMessageId, setLastScrolledMessageId] = useState<string | null>(null);

  const currentQuestion = useMemo(() => questions[currentIndex] ?? null, [questions, currentIndex]);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (lastMsg && lastMsg.role === "assistant" && lastMsg.id !== lastScrolledMessageId && !lastMsg.isTyping) {
      const el = document.getElementById(`msg-${lastMsg.id}`);
      if (el) {
        el.scrollIntoView({ block: "start", behavior: "smooth" });
        setLastScrolledMessageId(lastMsg.id);
      }
    }
  }, [messages, lastScrolledMessageId]);

  function pushAssistantMessage(text: string, isTyping = false) {
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "assistant", text, isTyping },
    ]);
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
      setError("Escribe un nombre o seudónimo para iniciar");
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

  async function advanceQuestionnaire() {
    if (!sessionId) return;

    if (currentIndex + 1 < questions.length) {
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
    pushAssistantMessage(finishData.aiFeedback ?? "He analizado tus respuestas. Aquí tienes tu guía espiritual personalizada.", true);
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

      await advanceQuestionnaire();
    } catch (selectError) {
      const message = selectError instanceof Error ? selectError.message : "No fue posible guardar la respuesta";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function skipQuestion() {
    if (!sessionId || !currentQuestion) return;

    setLoading(true);
    setError(null);

    try {
      pushUserMessage("Prefiero no responder");
      await advanceQuestionnaire();
    } catch (skipError) {
      const message = skipError instanceof Error ? skipError.message : "No fue posible continuar el cuestionario";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function submitFeedback(choice: AlignmentChoice) {
    if (!result || !sessionId || feedbackSaved || feedbackLoading) return;

    const selectedOption = alignmentOptions.find((option) => option.choice === choice);
    if (!selectedOption) return;

    setFeedbackLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/chat/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          recommendationId: result.recommendationId,
          alignmentChoice: choice,
          alignmentScore: selectedOption.score,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "No fue posible guardar tu respuesta");
      }

      setFeedbackChoice(choice);
      setFeedbackSaved(true);
    } catch (feedbackError) {
      setError(feedbackError instanceof Error ? feedbackError.message : "No fue posible guardar tu respuesta");
    } finally {
      setFeedbackLoading(false);
    }
  }

  function sendMessage() {
    if (loading) return;
    if (!sessionId) {
      startSession();
    }
  }

  const canStart = !sessionId;
  const completedCount = Math.min(currentIndex, questions.length);
  const totalQuestions = questions.length;
  const hasProgress = sessionId && !result && totalQuestions > 0;
  const scores = result?.scores ?? [];

  return (
    <div className="mx-auto flex w-full min-w-0 flex-col overflow-hidden rounded-2xl chat-card-shadow sm:rounded-3xl" style={{ background: "var(--cream)", border: "1px solid var(--border)" }}>
      {/* Header */}
    <div className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4" style={{ background: "var(--primary)" }}>
      <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div className="flex items-center justify-center h-9 w-9 rounded-full" style={{ background: "rgba(255,255,255,0.12)" }}>
            <Leaf className="h-5 w-5 text-white" />
          </div>
        <div className="min-w-0">
          <p className="text-sm font-semibold leading-snug text-white sm:text-base">Asistente de Recomendación de Planes</p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.7)" }}>Monasterio Khabsz</p>
          </div>
        <div className="ml-2 hidden items-center gap-1.5 sm:flex">
            <motion.span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: "var(--success)" }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <span className="text-xs" style={{ color: "rgba(255,255,255,0.85)" }}>Disponible ahora</span>
          </div>
        </div>
        <MessageSquareMore className="hidden h-6 w-6 shrink-0 sm:block" style={{ color: "rgba(255,255,255,0.6)" }} />
      </div>

      {/* Progress bar */}
      <AnimatePresence>
        {hasProgress ? (
          <motion.div
            key="progress"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden px-3 pb-2 pt-4 sm:px-6"
            style={{ background: "var(--cream)" }}
          >
            <div className="flex items-center gap-3">
              <div className="chat-progress-bar flex-1">
                <div className="chat-progress-fill" style={{ width: `${(completedCount / totalQuestions) * 100}%` }} />
              </div>
              <span className="text-sm font-medium whitespace-nowrap" style={{ color: "var(--muted-foreground)" }}>
                {completedCount}/{totalQuestions}
              </span>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Chat messages */}
      <div
        className="chat-messages flex flex-col gap-5 overflow-y-auto px-3 py-4 sm:px-6 sm:py-7"
        style={{ background: "var(--cream)" }}
      >
        <AnimatePresence initial={false}>
          {messages.map((message) => (
            <motion.div
              key={message.id}
              id={`msg-${message.id}`}
              layout
              variants={messageVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className={`flex min-w-0 gap-3 ${message.role === "assistant" ? "justify-start" : "justify-end"}`}
            >
              {message.role === "assistant" ? (
                <motion.div
                  variants={iconVariants}
                  initial="hidden"
                  animate="visible"
                  className="flex items-center justify-center h-8 w-8 mt-0.5 shrink-0 rounded-full"
                  style={{ background: "var(--secondary)" }}
                >
                  <Leaf className="h-4 w-4" style={{ color: "var(--primary)" }} />
                </motion.div>
              ) : null}
              <div
                className={`min-w-0 px-3 py-3 leading-relaxed sm:px-5 sm:py-4 ${message.role === "assistant" ? "max-w-[calc(100%-2.75rem)]" : "max-w-[90%]"} sm:max-w-[85%]`}
                style={{
                  borderRadius: message.role === "assistant" ? "1.25rem 1.25rem 1.25rem 0.25rem" : "1.25rem 1.25rem 0.25rem 1.25rem",
                  background: message.role === "assistant" ? "var(--beige)" : "var(--primary)",
                  border: message.role === "assistant" ? "1px solid var(--border)" : "none",
                  color: message.role === "user" ? "var(--cream)" : "var(--foreground)",
                }}
              >
                <p className="text-sm leading-relaxed" style={{ textWrap: "pretty", overflowWrap: "anywhere", color: "inherit" }}>
                  {message.isTyping ? (
                    <TypewriterText text={message.text} speed={25} />
                  ) : (
                    message.text
                  )}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>

        {typing ? (
          <div className="flex gap-3 justify-start">
            <div className="flex items-center justify-center h-8 w-8 mt-0.5 shrink-0 rounded-full" style={{ background: "var(--secondary)" }}>
              <Leaf className="h-4 w-4" style={{ color: "var(--primary)" }} />
            </div>
            <TypingIndicator />
          </div>
        ) : null}

        {/* Question options */}
        {currentQuestion && !result ? (
          <motion.div
            key={currentQuestion.id}
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.08 } },
            }}
            className="mt-2 ml-0 space-y-2 sm:ml-11"
          >
            <motion.p
              variants={optionVariants}
              className="text-base font-semibold"
              style={{ fontFamily: "var(--font-display)", color: "var(--primary)", textWrap: "balance" }}
            >
              {currentQuestion.text}
            </motion.p>
            <div className="grid gap-2.5">
              {currentQuestion.options.map((option) => (
                <motion.button
                  key={option.id}
                  variants={optionVariants}
                  type="button"
                  disabled={loading}
                  onClick={() => selectOption(option)}
                  className="min-h-11 cursor-pointer rounded-xl px-4 py-3.5 text-left text-base transition-colors duration-150 disabled:cursor-default disabled:opacity-50 sm:px-5"
                  style={{
                    background: "var(--cream)",
                    border: "1px solid var(--border)",
                    color: "var(--foreground)",
                  }}
                  whileTap={{ scale: 0.96 }}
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
                </motion.button>
              ))}
              <motion.button
                variants={optionVariants}
                type="button"
                disabled={loading}
                onClick={skipQuestion}
                className="min-h-11 cursor-pointer rounded-xl px-4 py-3.5 text-left text-base transition-colors duration-150 disabled:cursor-default disabled:opacity-50 sm:px-5"
                style={{
                  background: "var(--beige)",
                  border: "1px solid var(--border)",
                  color: "var(--muted-foreground)",
                }}
                whileTap={{ scale: 0.96 }}
              >
                Prefiero no responder
              </motion.button>
            </div>
          </motion.div>
        ) : null}

        {/* Result card */}
        {result ? (
          <motion.div
            key="result-card"
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.1 } },
            }}
            className="min-w-0 space-y-5 rounded-2xl p-4 sm:p-6"
            style={{
              background: "linear-gradient(135deg, var(--cream) 0%, var(--beige) 100%)",
              border: "1px solid var(--border)",
            }}
          >
            <motion.div variants={resultSectionVariants} className="text-center">
              <p className="text-xs font-medium uppercase tracking-widest" style={{ color: "var(--muted-foreground)" }}>
                Tu guía espiritual
              </p>
              <h2
                className="mt-2 text-2xl font-semibold"
                style={{ fontFamily: "var(--font-display)", color: "var(--foreground)" }}
              >
                {result.decisionDetails.type === "REVISION_ACLARATORIA"
                  ? "Revisión aclaratoria"
                  : result.category.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                {result.decisionDetails.message}
              </p>
            </motion.div>

            <motion.div variants={resultSectionVariants} className="space-y-2">
              <h3 className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                {result.decisionDetails.type === "REVISION_ACLARATORIA"
                  ? "Plan de referencia"
                  : "Plan recomendado"}: {result.plan.title}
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
                className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-center text-sm font-medium transition-colors duration-150 sm:px-6"
                style={{ background: "var(--primary)", color: "var(--cream)" }}
                onMouseEnter={(e) => { e.currentTarget.style.background = "color-mix(in srgb, var(--primary) 85%, white)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = "var(--primary)"; }}
              >
                Ver plan completo
              </a>
              {result.secondaryPlan ? (
                <div className="space-y-2 pt-3">
                  <h3 className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                    Plan complementario: {result.secondaryPlan.title}
                  </h3>
                  {result.secondaryPlan.description ? (
                    <p className="text-sm leading-relaxed" style={{ color: "var(--muted-foreground)" }}>
                      {result.secondaryPlan.description}
                    </p>
                  ) : null}
                  <a
                    href={result.secondaryPlan.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-center text-sm font-medium transition-colors duration-150 sm:px-6"
                    style={{ background: "var(--primary)", color: "var(--cream)" }}
                  >
                    Ver plan complementario
                  </a>
                </div>
              ) : null}
            </motion.div>

            <motion.div
              variants={resultSectionVariants}
              className="rounded-xl p-4 text-center sm:p-5"
              style={{ border: "1px solid var(--border)", background: "var(--beige)" }}
            >
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted-foreground)" }}>
                Código de consulta
              </p>
              <p className="mt-1 text-lg font-bold tracking-wider" style={{ color: "var(--primary)", fontFamily: "var(--font-display)" }}>
                {result.code}
              </p>
              <p className="mt-1 text-xs" style={{ color: "var(--muted-foreground)" }}>
                Guarda este código para consultar tu recomendación después.
              </p>
            </motion.div>

            <motion.div variants={resultSectionVariants} className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted-foreground)" }}>
                Puntajes por categoría
              </p>
              {scores.map((score, index) => {
                const pct = score.normalizedIndex;
                return (
                  <div key={score.categoryId} className="space-y-0.5">
                    <div className="flex items-center justify-between text-sm">
                      <span style={{ color: "var(--foreground)" }}>{score.categoryName}</span>
                      <span style={{ color: "var(--muted-foreground)" }}>{pct.toFixed(2)}%</span>
                    </div>
                    <div className="chat-score-bar">
                      <div className="chat-score-fill" style={{ width: `${pct}%`, background: getScoreColor(index) }} />
                    </div>
                  </div>
                );
              })}
            </motion.div>

            <motion.div
              variants={resultSectionVariants}
              className="space-y-3 rounded-xl p-4 sm:p-5"
              style={{ border: "1px solid var(--border)", background: "var(--cream)" }}
            >
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--primary)" }}>
                  ¿Qué tan acorde sientes que es este plan con tu momento actual?
                </p>
                <p className="mt-1 text-xs" style={{ color: "var(--muted-foreground)" }}>
                  Tu respuesta nos ayuda a mejorar las recomendaciones futuras.
                </p>
              </div>

              {feedbackSaved ? (
                <p
                  className="rounded-lg px-4 py-3 text-sm text-center"
                  style={{ background: "var(--secondary)", color: "var(--primary)" }}
                >
                  Gracias, tu valoración fue registrada.
                </p>
              ) : (
                <div className="grid gap-2">
                  {alignmentOptions.map((option) => (
                    <motion.button
                      key={option.choice}
                      type="button"
                      disabled={feedbackLoading}
                      onClick={() => submitFeedback(option.choice)}
                      className="w-full rounded-xl px-4 py-3 text-left transition-colors disabled:opacity-50"
                      style={{
                        border: "1px solid var(--border)",
                        background:
                          feedbackChoice === option.choice ? "var(--secondary)" : "#fff",
                        color: "var(--foreground)",
                      }}
                      whileTap={{ scale: 0.96 }}
                    >
                      <span className="block text-sm font-semibold">{option.label}</span>
                      <span className="block text-xs" style={{ color: "var(--muted-foreground)" }}>
                        {option.description}
                      </span>
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </div>

      {/* Bottom input */}
      <div className="px-3 py-4 sm:px-6 sm:py-6" style={{ borderTop: "1px solid var(--border)", background: "var(--cream)" }}>
        {canStart ? (
          <div className="relative rounded-xl shadow-sm">
            <input
              className="min-h-12 w-full rounded-xl border p-3 pr-14 text-base outline-none transition-colors duration-150 sm:p-4 sm:pr-14"
              style={{
                borderColor: "var(--border)",
                background: "#fff",
                color: "var(--foreground)",
              }}
              onFocus={(e) => { e.currentTarget.style.borderColor = "var(--primary)"; e.currentTarget.style.boxShadow = "0 0 0 3px rgba(29, 67, 57, 0.12)"; }}
              onBlur={(e) => { e.currentTarget.style.borderColor = "var(--border)"; e.currentTarget.style.boxShadow = "none"; }}
              placeholder="Escribe tu nombre o seudónimo aquí..."
              value={inputMessage}
              onChange={(event) => setInputMessage(event.target.value)}
              onKeyDown={(event) => event.key === "Enter" && sendMessage()}
            />
            <button
              type="button"
              disabled={loading}
              onClick={sendMessage}
              className="absolute right-4 top-1/2 -translate-y-1/2 p-2 rounded-full transition-colors duration-150 disabled:opacity-50"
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
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-center text-sm"
            style={{ color: "var(--destructive)" }}
          >
            {error}
          </motion.p>
        ) : null}
      </div>
    </div>
  );
}
