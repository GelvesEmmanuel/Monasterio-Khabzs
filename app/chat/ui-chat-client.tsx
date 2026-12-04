"use client";

import { useMemo, useState, useEffect, useCallback } from "react";
import { AnimatePresence, motion, type Variants } from "framer-motion";
import { Leaf, LoaderCircle, RotateCcw, Send } from "lucide-react";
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
  plan: {
    id: number;
    title: string;
    description: string | null;
    pdfUrl: string;
  };
  secondaryPlan: {
    id: number;
    title: string;
    description: string | null;
    pdfUrl: string;
    categoryId: number;
  } | null;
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

type AlignmentChoice =
  | "VERY_ALIGNED"
  | "SOMEWHAT_ALIGNED"
  | "LOW_ALIGNMENT"
  | "NOT_ALIGNED";

type PersistedChatState = {
  version: 2;
  lastActivityAt: number;
  sessionId: string;
  questions: ChatQuestion[];
  currentIndex: number;
  result: FinishResult | null;
  feedbackChoice: AlignmentChoice | null;
  feedbackSaved: boolean;
  messages: Message[];
};

const CHAT_STORAGE_KEY = "monasterio-chat-session";
const CHAT_SESSION_TIMEOUT_MS = 2 * 60 * 60 * 1000;

function getCurrentTimestamp(): number {
  return Date.now();
}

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

function createWelcomeMessage(): Message {
  return {
    id: "welcome",
    role: "assistant",
    text: "Hola, soy tu guía espiritual. Este sistema hará algunas preguntas para identificar tus intereses y necesidades de orientación espiritual. Según tus respuestas, el motor analizará las categorías asociadas y generará una recomendación orientativa. Las recomendaciones no representan un diagnóstico ni una evaluación definitiva y Para empezar escribe un nombre o seudonimo si lo prefieres",
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isChatOption(value: unknown): value is ChatOption {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.text === "string" &&
    typeof value.ordinalValue === "number"
  );
}

function isChatQuestion(value: unknown): value is ChatQuestion {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.text === "string" &&
    typeof value.order === "number" &&
    typeof value.categoryId === "number" &&
    typeof value.weight === "number" &&
    isRecord(value.category) &&
    typeof value.category.id === "number" &&
    typeof value.category.name === "string" &&
    Array.isArray(value.options) &&
    value.options.every(isChatOption)
  );
}

function normalizeChatQuestion(value: unknown): ChatQuestion | null {
  if (isChatQuestion(value)) return value;

  if (
    !isRecord(value) ||
    typeof value.id !== "number" ||
    typeof value.text !== "string" ||
    typeof value.order !== "number" ||
    typeof value.category_id !== "number" ||
    typeof value.weight !== "number" ||
    !isRecord(value.categories) ||
    typeof value.categories.id !== "number" ||
    typeof value.categories.name !== "string" ||
    !Array.isArray(value.options)
  ) {
    return null;
  }

  const options: ChatOption[] = [];
  for (const option of value.options) {
    if (
      !isRecord(option) ||
      typeof option.id !== "number" ||
      typeof option.text !== "string" ||
      typeof option.ordinal_value !== "number"
    ) {
      return null;
    }
    options.push({
      id: option.id,
      text: option.text,
      ordinalValue: option.ordinal_value,
    });
  }

  return {
    id: value.id,
    text: value.text,
    order: value.order,
    categoryId: value.category_id,
    weight: value.weight,
    category: {
      id: value.categories.id,
      name: value.categories.name,
    },
    options,
  };
}

function isMessage(value: unknown): value is Message {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    (value.role === "assistant" || value.role === "user") &&
    typeof value.text === "string" &&
    (value.isTyping === undefined || typeof value.isTyping === "boolean")
  );
}

function hasPlanFields(
  value: unknown,
): value is Record<string, unknown> & FinishResult["plan"] {
  return (
    isRecord(value) &&
    typeof value.id === "number" &&
    typeof value.title === "string" &&
    (value.description === null || typeof value.description === "string") &&
    typeof value.pdfUrl === "string"
  );
}

function isPlan(value: unknown): value is FinishResult["plan"] {
  return hasPlanFields(value);
}

function isSecondaryPlan(
  value: unknown,
): value is NonNullable<FinishResult["secondaryPlan"]> {
  return hasPlanFields(value) && typeof value.categoryId === "number";
}

function isFinishResult(value: unknown): value is FinishResult {
  return (
    isRecord(value) &&
    typeof value.recommendationId === "string" &&
    typeof value.code === "string" &&
    isRecord(value.category) &&
    typeof value.category.id === "number" &&
    typeof value.category.name === "string" &&
    isPlan(value.plan) &&
    (value.secondaryPlan === null || isSecondaryPlan(value.secondaryPlan)) &&
    isRecord(value.decisionDetails) &&
    typeof value.decisionDetails.type === "string" &&
    typeof value.decisionDetails.message === "string" &&
    Array.isArray(value.scores) &&
    value.scores.every(
      (score) =>
        isRecord(score) &&
        typeof score.categoryId === "number" &&
        typeof score.categoryName === "string" &&
        typeof score.normalizedIndex === "number",
    ) &&
    (value.aiFeedback === undefined || typeof value.aiFeedback === "string")
  );
}

function isAlignmentChoice(value: unknown): value is AlignmentChoice {
  return alignmentOptions.some((option) => option.choice === value);
}

function parsePersistedChatState(value: unknown): PersistedChatState | null {
  if (
    !isRecord(value) ||
    value.version !== 2 ||
    typeof value.lastActivityAt !== "number" ||
    !Number.isFinite(value.lastActivityAt) ||
    value.lastActivityAt > Date.now() ||
    Date.now() - value.lastActivityAt >= CHAT_SESSION_TIMEOUT_MS ||
    typeof value.sessionId !== "string" ||
    value.sessionId.length === 0 ||
    !Array.isArray(value.questions) ||
    typeof value.currentIndex !== "number" ||
    !Number.isInteger(value.currentIndex) ||
    value.currentIndex < 0 ||
    (value.result !== null && !isFinishResult(value.result)) ||
    (value.feedbackChoice !== null &&
      !isAlignmentChoice(value.feedbackChoice)) ||
    typeof value.feedbackSaved !== "boolean" ||
    !Array.isArray(value.messages) ||
    value.messages.length === 0 ||
    !value.messages.every(isMessage)
  ) {
    return null;
  }

  const questions: ChatQuestion[] = [];
  for (const question of value.questions) {
    const normalizedQuestion = normalizeChatQuestion(question);
    if (!normalizedQuestion) return null;
    questions.push(normalizedQuestion);
  }

  if (value.currentIndex > questions.length) return null;

  return {
    version: 2,
    lastActivityAt: value.lastActivityAt,
    sessionId: value.sessionId,
    questions,
    currentIndex: value.currentIndex,
    result: value.result,
    feedbackChoice: value.feedbackChoice,
    feedbackSaved: value.feedbackSaved,
    messages: value.messages,
  };
}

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

function TypewriterText({
  text,
  speed = 25,
  onComplete,
}: {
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
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [feedbackChoice, setFeedbackChoice] = useState<AlignmentChoice | null>(
    null,
  );
  const [feedbackSaved, setFeedbackSaved] = useState(false);
  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([createWelcomeMessage()]);
  const [lastScrolledMessageId, setLastScrolledMessageId] = useState<
    string | null
  >(null);
  const [isRestored, setIsRestored] = useState(false);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [lastActivityAt, setLastActivityAt] = useState<number | null>(null);

  const currentQuestion = useMemo(
    () => questions[currentIndex] ?? null,
    [questions, currentIndex],
  );

  const expireCurrentSession = useCallback(() => {
    let cleanupFailed = false;
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      cleanupFailed = true;
    }

    setSessionId(null);
    setInputMessage("");
    setQuestions([]);
    setCurrentIndex(0);
    setResult(null);
    setFeedbackChoice(null);
    setFeedbackSaved(false);
    setIsGeneratingPlan(false);
    setMessages([createWelcomeMessage()]);
    setLastActivityAt(null);
    setLastScrolledMessageId(null);
    setError(null);
    setStorageError(
      cleanupFailed
        ? "La sesión venció, pero no se pudo eliminar su progreso guardado."
        : "La sesión venció por inactividad. Inicia una nueva conversación para continuar.",
    );
  }, []);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    let savedState: string | null;

    try {
      savedState = window.localStorage.getItem(CHAT_STORAGE_KEY);
    } catch {
      setStorageError(
        "No fue posible acceder al almacenamiento local de este navegador.",
      );
      setIsRestored(true);
      return;
    }

    if (!savedState) {
      setIsRestored(true);
      return;
    }

    let parsedState: unknown;
    try {
      parsedState = JSON.parse(savedState);
    } catch {
      setStorageError(
        "No se pudo leer el progreso guardado. Se conservó; puedes iniciar una conversación nueva.",
      );
      setIsRestored(true);
      return;
    }

    const isLegacyState = isRecord(parsedState) && parsedState.version === 1;
    const wasExpired =
      isRecord(parsedState) &&
      typeof parsedState.lastActivityAt === "number" &&
      Number.isFinite(parsedState.lastActivityAt) &&
      Date.now() - parsedState.lastActivityAt >= CHAT_SESSION_TIMEOUT_MS;

    if (isLegacyState || wasExpired) {
      try {
        window.localStorage.removeItem(CHAT_STORAGE_KEY);
      } catch {
        setStorageError("La sesión venció, pero no se pudo eliminar su progreso guardado.");
        setIsRestored(true);
        return;
      }

      setStorageError(
        isLegacyState
          ? "El progreso anterior no tenía vencimiento y se eliminó. Inicia una nueva conversación."
          : "La sesión venció por inactividad. Inicia una nueva conversación para continuar.",
      );
      setIsRestored(true);
      return;
    }

    const restoredState = parsePersistedChatState(parsedState);
    if (!restoredState) {
      setStorageError(
        "El progreso guardado no tiene un formato reconocido. Se conservó; puedes iniciar una conversación nueva.",
      );
      setIsRestored(true);
      return;
    }

    setSessionId(restoredState.sessionId);
    setQuestions(restoredState.questions);
    setCurrentIndex(restoredState.currentIndex);
    setResult(restoredState.result);
    setFeedbackChoice(restoredState.feedbackChoice);
    setFeedbackSaved(restoredState.feedbackSaved);
    setMessages(restoredState.messages);
    setLastActivityAt(restoredState.lastActivityAt);
    setIsRestored(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!isRestored || !sessionId || !lastActivityAt || loading || feedbackLoading) return;

    const savedState: PersistedChatState = {
      version: 2,
      lastActivityAt,
      sessionId,
      questions,
      currentIndex,
      result,
      feedbackChoice,
      feedbackSaved,
      messages,
    };

    try {
      window.localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(savedState));
      setStorageError(null);
    } catch {
      setStorageError(
        "No se pudo guardar el progreso en este navegador. Evita recargar la página.",
      );
    }
  }, [
    isRestored,
    lastActivityAt,
    sessionId,
    questions,
    currentIndex,
    result,
    feedbackChoice,
    feedbackSaved,
    messages,
    loading,
    feedbackLoading,
  ]);
  /* eslint-enable react-hooks/set-state-in-effect */

  useEffect(() => {
    if (!sessionId || !lastActivityAt) return;

    const remainingTime =
      CHAT_SESSION_TIMEOUT_MS - (Date.now() - lastActivityAt);
    if (remainingTime <= 0) {
      expireCurrentSession();
      return;
    }

    const timeoutId = window.setTimeout(
      expireCurrentSession,
      remainingTime,
    );
    return () => window.clearTimeout(timeoutId);
  }, [sessionId, lastActivityAt, expireCurrentSession]);

  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (
      lastMsg &&
      lastMsg.role === "assistant" &&
      lastMsg.id !== lastScrolledMessageId &&
      !lastMsg.isTyping
    ) {
      const el = document.getElementById(`msg-${lastMsg.id}`);
      if (el) {
        el.scrollIntoView({ block: "start", behavior: "smooth" });
        setLastScrolledMessageId(lastMsg.id);
      }
    }
  }, [messages, lastScrolledMessageId]);

  function pushAssistantMessage(text: string, isTyping = false) {
    setLastActivityAt(getCurrentTimestamp());
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "assistant", text, isTyping },
    ]);
  }

  function pushUserMessage(text: string) {
    setLastActivityAt(getCurrentTimestamp());
    setMessages((prev) => [
      ...prev,
      { id: crypto.randomUUID(), role: "user", text },
    ]);
  }

  async function fetchQuestions() {
    const response = await fetch("/api/chat/preguntas", { cache: "no-store" });
    if (!response.ok) throw new Error("No fue posible cargar las preguntas");
    const payload: unknown = await response.json();
    if (!Array.isArray(payload))
      throw new Error("La respuesta de preguntas no es válida");

    const loadedQuestions: ChatQuestion[] = [];
    for (const question of payload) {
      const normalizedQuestion = normalizeChatQuestion(question);
      if (!normalizedQuestion)
        throw new Error("Una pregunta recibida no tiene un formato válido");
      loadedQuestions.push(normalizedQuestion);
    }
    return loadedQuestions;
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
      try {
        window.localStorage.removeItem(CHAT_STORAGE_KEY);
        setStorageError(null);
      } catch {
        setStorageError(
          "No se pudo limpiar el progreso anterior en este navegador.",
        );
      }

      pushUserMessage(normalizedName);

      const startResponse = await fetch("/api/chat/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userName: normalizedName }),
      });

      if (!startResponse.ok) {
        const body = (await startResponse.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "No fue posible iniciar la sesión");
      }

      const startData = (await startResponse.json()) as {
        sessionId: string;
        userName: string;
      };
      const loadedQuestions = await fetchQuestions();

      setSessionId(startData.sessionId);
      setLastActivityAt(getCurrentTimestamp());
      setQuestions(loadedQuestions);
      setCurrentIndex(0);
      setInputMessage("");

      if (loadedQuestions.length === 0) {
        pushAssistantMessage("No hay preguntas disponibles en este momento.");
      } else {
        setTyping(true);
        await new Promise((r) => setTimeout(r, 800));
        setTyping(false);
        pushAssistantMessage(
          `Gracias ${startData.userName}. Empecemos con la primera pregunta.`,
        );
      }
    } catch (startError) {
      const message =
        startError instanceof Error
          ? startError.message
          : "No fue posible iniciar la sesión";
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

    setTyping(false);
    setIsGeneratingPlan(true);

    try {
      const finishResponse = await fetch("/api/chat/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId }),
      });

      if (!finishResponse.ok) {
        const body = (await finishResponse.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(
          body?.error ?? "No fue posible finalizar el cuestionario",
        );
      }

      const finishData = (await finishResponse.json()) as FinishResult;
      setResult(finishData);
      pushAssistantMessage(
        finishData.aiFeedback ??
          "He analizado tus respuestas. Aquí tienes tu guía espiritual personalizada.",
        true,
      );
    } finally {
      setIsGeneratingPlan(false);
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
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "No fue posible guardar la respuesta");
      }

      await advanceQuestionnaire();
    } catch (selectError) {
      const message =
        selectError instanceof Error
          ? selectError.message
          : "No fue posible guardar la respuesta";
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
      const message =
        skipError instanceof Error
          ? skipError.message
          : "No fue posible continuar el cuestionario";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function submitFeedback(choice: AlignmentChoice) {
    if (!result || !sessionId || feedbackSaved || feedbackLoading) return;

    const selectedOption = alignmentOptions.find(
      (option) => option.choice === choice,
    );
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
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(body?.error ?? "No fue posible guardar tu respuesta");
      }

      setFeedbackChoice(choice);
      setFeedbackSaved(true);
      setLastActivityAt(getCurrentTimestamp());
    } catch (feedbackError) {
      setError(
        feedbackError instanceof Error
          ? feedbackError.message
          : "No fue posible guardar tu respuesta",
      );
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

  function startNewChat() {
    let storageCleanupFailed = false;
    try {
      window.localStorage.removeItem(CHAT_STORAGE_KEY);
    } catch {
      storageCleanupFailed = true;
    }

    setSessionId(null);
    setInputMessage("");
    setQuestions([]);
    setCurrentIndex(0);
    setResult(null);
    setFeedbackChoice(null);
    setFeedbackSaved(false);
    setIsGeneratingPlan(false);
    setMessages([createWelcomeMessage()]);
    setLastActivityAt(null);
    setLastScrolledMessageId(null);
    setError(null);
    setStorageError(
      storageCleanupFailed
        ? "El chat se reinició, pero no se pudo borrar su progreso guardado en este navegador."
        : null,
    );
  }
  // copiar codigo de consulta por click
  const manejarCopia = async () => {
     if (!result?.code) return; 
    try {
      
      await navigator.clipboard.writeText(result.code);

     
      setCopiado(true);

      
      setTimeout(() => setCopiado(false), 2000);
    } catch (err) {
      console.error("Error al copiar el código:", err);
    }
  };

  const canStart = !sessionId;
  const completedCount = Math.min(
    currentIndex + (isGeneratingPlan ? 1 : 0),
    questions.length,
  );
  const totalQuestions = questions.length;
  const hasProgress = sessionId && !result && totalQuestions > 0;
  const scores = result?.scores ?? [];

  return (
    <div
      className="mx-auto flex w-full min-w-0 flex-col overflow-hidden rounded-2xl chat-card-shadow sm:rounded-3xl"
      style={{ background: "var(--cream)", border: "1px solid var(--border)" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-2 px-3 py-3 sm:px-4"
        style={{ background: "var(--primary)" }}
      >
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <div
            className="flex items-center justify-center h-9 w-9 rounded-full"
            style={{ background: "rgba(255,255,255,0.12)" }}
          >
            <Leaf className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-white sm:text-base">
              Asistente de Recomendación de Planes
            </p>
            <p className="text-xs" style={{ color: "rgba(255,255,255,0.7)" }}>
              Monasterio Khabsz
            </p>
          </div>
          <div className="ml-2 hidden items-center gap-1.5 sm:flex">
            <motion.span
              className="h-2.5 w-2.5 rounded-full"
              style={{ background: "var(--success)" }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
            />
            <span
              className="text-xs"
              style={{ color: "rgba(255,255,255,0.85)" }}
            >
              Disponible ahora
            </span>
          </div>
        </div>
        <button
          type="button"
          disabled={loading || feedbackLoading || isGeneratingPlan}
          onClick={startNewChat}
          aria-label="Reiniciar chat y borrar el progreso guardado"
          title="Reiniciar chat"
          className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full border px-3 text-xs font-medium text-white transition-colors duration-150 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-50 sm:px-4 sm:text-sm"
          style={{ borderColor: "rgba(255,255,255,0.35)" }}
        >
          <RotateCcw className="h-4 w-4" />
          <span>Reiniciar chat</span>
        </button>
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
                <div
                  className="chat-progress-fill"
                  style={{
                    width: `${(completedCount / totalQuestions) * 100}%`,
                  }}
                />
              </div>
              <span
                className="text-sm font-medium whitespace-nowrap"
                style={{ color: "var(--muted-foreground)" }}
              >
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
                  <Leaf
                    className="h-4 w-4"
                    style={{ color: "var(--primary)" }}
                  />
                </motion.div>
              ) : null}
              <div
                className={`min-w-0 px-3 py-3 leading-relaxed sm:px-5 sm:py-4 ${message.role === "assistant" ? "max-w-[calc(100%-2.75rem)]" : "max-w-[90%]"} sm:max-w-[85%]`}
                style={{
                  borderRadius:
                    message.role === "assistant"
                      ? "1.25rem 1.25rem 1.25rem 0.25rem"
                      : "1.25rem 1.25rem 0.25rem 1.25rem",
                  background:
                    message.role === "assistant"
                      ? "var(--beige)"
                      : "var(--primary)",
                  border:
                    message.role === "assistant"
                      ? "1px solid var(--border)"
                      : "none",
                  color:
                    message.role === "user"
                      ? "var(--cream)"
                      : "var(--foreground)",
                }}
              >
                <p
                  className="text-sm leading-relaxed"
                  style={{
                    textWrap: "pretty",
                    overflowWrap: "anywhere",
                    color: "inherit",
                  }}
                >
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
            <div
              className="flex items-center justify-center h-8 w-8 mt-0.5 shrink-0 rounded-full"
              style={{ background: "var(--secondary)" }}
            >
              <Leaf className="h-4 w-4" style={{ color: "var(--primary)" }} />
            </div>
            <TypingIndicator />
          </div>
        ) : null}

        {isGeneratingPlan ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            role="status"
            aria-live="polite"
            className="flex min-w-0 gap-3 justify-start"
          >
            <div
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
              style={{ background: "var(--secondary)" }}
            >
              <Leaf className="h-4 w-4" style={{ color: "var(--primary)" }} />
            </div>
            <div
              className="flex min-w-0 items-start gap-2 rounded-2xl rounded-bl-sm px-4 py-3"
              style={{
                background: "var(--beige)",
                border: "1px solid var(--border)",
              }}
            >
              <LoaderCircle
                className="mt-0.5 h-4 w-4 shrink-0 animate-spin"
                style={{ color: "var(--primary)" }}
                aria-hidden="true"
              />
              <p
                className="text-sm leading-relaxed"
                style={{ color: "var(--foreground)", textWrap: "pretty" }}
              >
                ¡Gracias por responder! Estoy preparando tu plan personalizado.
                Puede tardar unos momentos; enseguida te lo mostraré.
              </p>
            </div>
          </motion.div>
        ) : null}

        {/* Question options */}
        {currentQuestion && !result && !isGeneratingPlan ? (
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
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--primary)",
                textWrap: "balance",
              }}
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
              background:
                "linear-gradient(135deg, var(--cream) 0%, var(--beige) 100%)",
              border: "1px solid var(--border)",
            }}
          >
            <motion.div
              variants={resultSectionVariants}
              className="text-center"
            >
              <p
                className="text-xs font-medium uppercase tracking-widest"
                style={{ color: "var(--muted-foreground)" }}
              >
                Tu guía espiritual
              </p>
              <h2
                className="mt-2 text-2xl font-semibold"
                style={{
                  fontFamily: "var(--font-display)",
                  color: "var(--foreground)",
                }}
              >
                {result.decisionDetails.type === "REVISION_ACLARATORIA"
                  ? "Revisión aclaratoria"
                  : result.decisionDetails.type === "PLAN_MANTENIMIENTO_GENERAL"
                    ? result.plan.title
                    : result.category.name}
              </h2>
              <p
                className="mt-2 text-sm leading-relaxed"
                style={{ color: "var(--muted-foreground)" }}
              >
                {result.decisionDetails.message}
              </p>
            </motion.div>

            <motion.div variants={resultSectionVariants} className="space-y-2">
              <h3
                className="text-sm font-semibold"
                style={{ color: "var(--primary)" }}
              >
                {result.decisionDetails.type === "REVISION_ACLARATORIA"
                  ? "Plan de referencia"
                  : "Plan recomendado"}
                : {result.plan.title}
              </h3>
              {result.plan.description ? (
                <p
                  className="text-sm leading-relaxed"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  {result.plan.description}
                </p>
              ) : null}
              <a
                href={result.plan.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-center text-sm font-medium transition-colors duration-150 sm:px-6"
                style={{ background: "var(--primary)", color: "var(--cream)" }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background =
                    "color-mix(in srgb, var(--primary) 85%, white)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "var(--primary)";
                }}
              >
                Ver plan completo
              </a>
              {result.secondaryPlan ? (
                <div className="space-y-2 pt-3">
                  <h3
                    className="text-sm font-semibold"
                    style={{ color: "var(--primary)" }}
                  >
                    Plan complementario: {result.secondaryPlan.title}
                  </h3>
                  {result.secondaryPlan.description ? (
                    <p
                      className="text-sm leading-relaxed"
                      style={{ color: "var(--muted-foreground)" }}
                    >
                      {result.secondaryPlan.description}
                    </p>
                  ) : null}
                  <a
                    href={result.secondaryPlan.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center justify-center rounded-full px-5 py-2.5 text-center text-sm font-medium transition-colors duration-150 sm:px-6"
                    style={{
                      background: "var(--primary)",
                      color: "var(--cream)",
                    }}
                  >
                    Ver plan complementario
                  </a>
                </div>
              ) : null}
            </motion.div>

            <motion.div
              variants={resultSectionVariants}
              className="rounded-xl p-4 text-center sm:p-5"
              style={{
                border: "1px solid var(--border)",
                background: "var(--beige)",
              }}
            >
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--muted-foreground)" }}
              >
                Código de consulta
              </p>

              {/* Agregamos cursor-pointer, un efecto hover y el evento onClick */}
              <p
                onClick={manejarCopia}
                className="mt-1 text-lg font-bold tracking-wider cursor-pointer hover:opacity-80 transition-opacity active:scale-95 duration-150"
                style={{
                  color: "var(--primary)",
                  fontFamily: "var(--font-display)",
                }}
                title="Haz clic para copiar"
              >
                {result.code}
              </p>

              {/* El texto cambia dinámicamente si el usuario ya hizo clic */}
              <p
                className="mt-1 text-xs transition-colors duration-200"
                style={{
                  color: copiado ? "var(--primary)" : "var(--muted-foreground)",
                }}
              >
                {copiado
                  ? "✨ ¡Código copiado al portapapeles! ✨"
                  : "Haz clic sobre el código para copiarlo."}
              </p>
            </motion.div>

            <motion.div variants={resultSectionVariants} className="space-y-2">
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--muted-foreground)" }}
              >
                Puntajes por categoría
              </p>
              {scores.map((score, index) => {
                const pct = score.normalizedIndex;
                return (
                  <div key={score.categoryId} className="space-y-0.5">
                    <div className="flex items-center justify-between text-sm">
                      <span style={{ color: "var(--foreground)" }}>
                        {score.categoryName}
                      </span>
                      <span style={{ color: "var(--muted-foreground)" }}>
                        {pct.toFixed(2)}%
                      </span>
                    </div>
                    <div className="chat-score-bar">
                      <div
                        className="chat-score-fill"
                        style={{
                          width: `${pct}%`,
                          background: getScoreColor(index),
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </motion.div>

            <motion.div
              variants={resultSectionVariants}
              className="space-y-3 rounded-xl p-4 sm:p-5"
              style={{
                border: "1px solid var(--border)",
                background: "var(--cream)",
              }}
            >
              <div>
                <p
                  className="text-sm font-semibold"
                  style={{ color: "var(--primary)" }}
                >
                  ¿Qué tan acorde sientes que es este plan con tu momento
                  actual?
                </p>
                <p
                  className="mt-1 text-xs"
                  style={{ color: "var(--muted-foreground)" }}
                >
                  Tu respuesta nos ayuda a mejorar las recomendaciones futuras.
                </p>
              </div>

              {feedbackSaved ? (
                <p
                  className="rounded-lg px-4 py-3 text-sm text-center"
                  style={{
                    background: "var(--secondary)",
                    color: "var(--primary)",
                  }}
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
                          feedbackChoice === option.choice
                            ? "var(--secondary)"
                            : "#fff",
                        color: "var(--foreground)",
                      }}
                      whileTap={{ scale: 0.96 }}
                    >
                      <span className="block text-sm font-semibold">
                        {option.label}
                      </span>
                      <span
                        className="block text-xs"
                        style={{ color: "var(--muted-foreground)" }}
                      >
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
      <div
        className="px-3 py-4 sm:px-6 sm:py-6"
        style={{
          borderTop: "1px solid var(--border)",
          background: "var(--cream)",
        }}
      >
        {canStart ? (
          <div className="relative rounded-xl shadow-sm">
            <input
              className="min-h-12 w-full rounded-xl border p-3 pr-14 text-base outline-none transition-colors duration-150 sm:p-4 sm:pr-14"
              style={{
                borderColor: "var(--border)",
                background: "#fff",
                color: "var(--foreground)",
              }}
              onFocus={(e) => {
                e.currentTarget.style.borderColor = "var(--primary)";
                e.currentTarget.style.boxShadow =
                  "0 0 0 3px rgba(29, 67, 57, 0.12)";
              }}
              onBlur={(e) => {
                e.currentTarget.style.borderColor = "var(--border)";
                e.currentTarget.style.boxShadow = "none";
              }}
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
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--secondary)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "transparent";
              }}
            >
              <Send className="h-5 w-5" />
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3">
            <p
              className="text-center text-sm"
              style={{ color: "var(--muted-foreground)" }}
            >
              {result
                ? "Cuestionario finalizado. Gracias por tu participación."
                : "Selecciona una opción para continuar."}
            </p>
          </div>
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
        {storageError ? (
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-3 text-center text-sm"
            style={{ color: "var(--destructive)" }}
          >
            {storageError}
          </motion.p>
        ) : null}
      </div>
    </div>
  );
}
