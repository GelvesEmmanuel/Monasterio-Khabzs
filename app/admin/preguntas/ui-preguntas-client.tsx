"use client";

import { FormEvent, Fragment, useState } from "react";
import type { CategorySummary } from "@/types/category";
import type { OptionPayload } from "@/types/option";
import type { Question, QuestionPayload } from "@/types/question";
import {CircleHelp} from "lucide-react";
type QuestionOption = {
  id: number;
  questionId: number;
  categoryId: number;
  text: string;
  weight: number;
  category: CategorySummary;
};

type QuestionWithOptions = Question & {
  options: QuestionOption[];
};

type PreguntasClientProps = {
  initialCategories: CategorySummary[];
  initialQuestions: QuestionWithOptions[];
};

type QuestionFormState = {
  text: string;
  order: string;
};

type OptionFormState = {
  text: string;
  categoryId: string;
  weight: string;
};

const emptyQuestionForm: QuestionFormState = {
  text: "",
  order: "",
};

const emptyOptionForm: OptionFormState = {
  text: "",
  categoryId: "",
  weight: "",
};

export function PreguntasClient({ initialCategories, initialQuestions }: PreguntasClientProps) {
  const [categories] = useState<CategorySummary[]>(initialCategories);
  const [questions, setQuestions] = useState<QuestionWithOptions[]>(initialQuestions);
  const [questionForm, setQuestionForm] = useState<QuestionFormState>(emptyQuestionForm);
  const [editingQuestionId, setEditingQuestionId] = useState<number | null>(null);
  const [expandedQuestionId, setExpandedQuestionId] = useState<number | null>(null);
  const [optionDrafts, setOptionDrafts] = useState<Record<number, OptionFormState>>({});
  const [editingOption, setEditingOption] = useState<{
    id: number;
    questionId: number;
    form: OptionFormState;
  } | null>(null);
  const [savingQuestion, setSavingQuestion] = useState(false);
  const [savingOption, setSavingOption] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const hasCategories = categories.length > 0;

  function getOptionDraft(questionId: number) {
    return optionDrafts[questionId] ?? emptyOptionForm;
  }

  function setOptionDraft(questionId: number, next: OptionFormState) {
    setOptionDrafts((prev) => ({ ...prev, [questionId]: next }));
  }

  async function loadQuestions() {
    setError(null);

    try {
      const response = await fetch("/api/admin/preguntas", { cache: "no-store" });

      if (!response.ok) {
        throw new Error("No fue posible cargar las preguntas");
      }

      const data = (await response.json()) as QuestionWithOptions[];
      setQuestions(data);
    } catch {
      setError("No fue posible cargar las preguntas");
    }
  }

  async function onSubmitQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingQuestion(true);
    setError(null);

    const payload: QuestionPayload = {
      text: questionForm.text.trim(),
      order: Number(questionForm.order),
    };

    if (!payload.text || !Number.isInteger(payload.order) || payload.order <= 0) {
      setError("Debes completar texto y orden valido");
      setSavingQuestion(false);
      return;
    }

    try {
      const endpoint = editingQuestionId ? `/api/admin/preguntas/${editingQuestionId}` : "/api/admin/preguntas";
      const method = editingQuestionId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Error guardando la pregunta");
      }

      setQuestionForm(emptyQuestionForm);
      setEditingQuestionId(null);
      setShowForm(false);
      await loadQuestions();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Error guardando la pregunta";
      setError(message);
    } finally {
      setSavingQuestion(false);
    }
  }

  async function onDeleteQuestion(id: number) {
    const confirmed = window.confirm("Deseas eliminar esta pregunta? Sus opciones tambien se eliminaran.");
    if (!confirmed) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/admin/preguntas/${id}`, { method: "DELETE" });

      if (!response.ok) {
        throw new Error("No fue posible eliminar la pregunta");
      }

      if (editingQuestionId === id) {
        setEditingQuestionId(null);
        setQuestionForm(emptyQuestionForm);
      }

      if (expandedQuestionId === id) {
        setExpandedQuestionId(null);
      }

      await loadQuestions();
    } catch {
      setError("No fue posible eliminar la pregunta");
    }
  }

  function onEditQuestion(question: QuestionWithOptions) {
    setEditingQuestionId(question.id);
    setQuestionForm({ text: question.text, order: String(question.order) });
    setError(null);
    setShowForm(true);
  }

  async function onCreateOption(questionId: number) {
    setSavingOption(true);
    setError(null);

    const draft = getOptionDraft(questionId);

    const payload: OptionPayload = {
      text: draft.text.trim(),
      questionId,
      categoryId: Number(draft.categoryId),
      weight: Number(draft.weight),
    };

    if (!payload.text || !Number.isInteger(payload.categoryId) || payload.categoryId <= 0 || Number.isNaN(payload.weight)) {
      setError("Debes completar texto, categoria y peso valido");
      setSavingOption(false);
      return;
    }

    try {
      const response = await fetch("/api/admin/opciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Error guardando la opcion");
      }

      setOptionDraft(questionId, emptyOptionForm);
      await loadQuestions();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Error guardando la opcion";
      setError(message);
    } finally {
      setSavingOption(false);
    }
  }

  async function onUpdateOption() {
    if (!editingOption) {
      return;
    }

    setSavingOption(true);
    setError(null);

    const payload: OptionPayload = {
      text: editingOption.form.text.trim(),
      questionId: editingOption.questionId,
      categoryId: Number(editingOption.form.categoryId),
      weight: Number(editingOption.form.weight),
    };

    if (!payload.text || !Number.isInteger(payload.categoryId) || payload.categoryId <= 0 || Number.isNaN(payload.weight)) {
      setError("Debes completar texto, categoria y peso valido");
      setSavingOption(false);
      return;
    }

    try {
      const response = await fetch(`/api/admin/opciones/${editingOption.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Error actualizando la opcion");
      }

      setEditingOption(null);
      await loadQuestions();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Error actualizando la opcion";
      setError(message);
    } finally {
      setSavingOption(false);
    }
  }

  async function onDeleteOption(optionId: number) {
    const confirmed = window.confirm("Deseas eliminar esta opcion?");
    if (!confirmed) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/admin/opciones/${optionId}`, { method: "DELETE" });

      if (!response.ok) {
        throw new Error("No fue posible eliminar la opcion");
      }

      if (editingOption?.id === optionId) {
        setEditingOption(null);
      }

      await loadQuestions();
    } catch {
      setError("No fue posible eliminar la opcion");
    }
  }

  return (
    <section className="space-y-8">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-4xl font-semibold flex"> <CircleHelp/> Preguntas y opciones</h1>
        {!showForm && !editingQuestionId ? (
          <button type="button" onClick={() => setShowForm(true)} className="admin-btn-primary px-4 py-2 text-sm font-medium">
            + Agregar
          </button>
        ) : null}
      </div>
      <p style={{ color: "var(--text-secondary)" }}>Crea preguntas neutrales y define sus opciones con categoria y peso.</p>

      {showForm || editingQuestionId ? (
      <form onSubmit={onSubmitQuestion} className="admin-card space-y-4 p-6">
        <h2 className="text-2xl font-semibold">{editingQuestionId ? "Editar pregunta" : "Nueva pregunta"}</h2>
        <input
          className="admin-input w-full px-4 py-3"
          placeholder="Texto de la pregunta"
          value={questionForm.text}
          onChange={(event) => setQuestionForm((prev) => ({ ...prev, text: event.target.value }))}
        />
        <input
          type="number"
          min={1}
          className="admin-input w-full px-4 py-3"
          placeholder="Orden"
          value={questionForm.order}
          onChange={(event) => setQuestionForm((prev) => ({ ...prev, order: event.target.value }))}
        />
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={savingQuestion}
            className="admin-btn-primary px-5 py-2 text-sm font-medium disabled:opacity-60"
          >
            {savingQuestion ? "Guardando..." : editingQuestionId ? "Actualizar" : "Crear"}
          </button>
          {editingQuestionId ? (
            <button
              type="button"
              className="admin-btn-secondary px-4 py-2 text-sm"
                onClick={() => {
                  setEditingQuestionId(null);
                  setQuestionForm(emptyQuestionForm);
                  setError(null);
                  setShowForm(false);
                }}
            >
              Cancelar
            </button>
          ) : null}
          <button
            type="button"
            onClick={loadQuestions}
            className="admin-btn-secondary px-4 py-2 text-sm"
          >
            Recargar
          </button>
        </div>
      </form>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="admin-card overflow-hidden">
        <table className="min-w-full divide-y divide-neutral-200">
          <thead className="bg-neutral-50">
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Orden</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Pregunta</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-neutral-600">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {questions.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-sm text-neutral-500" colSpan={4}>
                  No hay preguntas registradas.
                </td>
              </tr>
            ) : (
              questions.map((question) => {
                const isExpanded = expandedQuestionId === question.id;
                const draft = getOptionDraft(question.id);

                return (
                  <Fragment key={question.id}>
                    <tr>
                      <td className="px-4 py-3 text-sm text-neutral-700">{question.id}</td>
                      <td className="px-4 py-3 text-sm text-neutral-700">{question.order}</td>
                      <td className="px-4 py-3 text-sm text-neutral-900">{question.text}</td>
                      <td className="px-4 py-3 text-right text-sm">
                        <div className="inline-flex gap-2">
                          <button
                            type="button"
                            className="rounded-md border border-neutral-300 px-3 py-1.5 text-black"
                            onClick={() => setExpandedQuestionId(isExpanded ? null : question.id)}
                          >
                            {isExpanded ? "Ocultar opciones" : "Ver opciones"}
                          </button>
                          <button
                            type="button"
                            className="rounded-md border border-neutral-300 px-3 py-1.5 text-black"
                            onClick={() => onEditQuestion(question)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="rounded-md border border-red-300 px-3 py-1.5 text-red-700"
                            onClick={() => onDeleteQuestion(question.id)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>

                    {isExpanded ? (
                      <tr>
                        <td colSpan={4} className="bg-neutral-50 p-4">
                          <div className="space-y-4 rounded-lg border border-neutral-200 bg-white p-4">
                            <h3 className="text-sm font-semibold" style={{ color: "var(--primary-dark)" }}>Opciones de esta pregunta</h3>

                            <div className="grid gap-2 md:grid-cols-4">
                              <input
                                className="admin-input px-3 py-2 text-sm"
                                placeholder="Texto de opcion"
                                value={draft.text}
                                onChange={(event) =>
                                  setOptionDraft(question.id, { ...draft, text: event.target.value })
                                }
                              />
                              <select
                                className="admin-input px-3 py-2 text-sm"
                                value={draft.categoryId}
                                disabled={!hasCategories}
                                onChange={(event) =>
                                  setOptionDraft(question.id, { ...draft, categoryId: event.target.value })
                                }
                              >
                                <option value="">Selecciona categoria</option>
                                {categories.map((category) => (
                                  <option key={category.id} value={category.id}>
                                    {category.name}
                                  </option>
                                ))}
                              </select>
                              <input
                                type="number"
                                step="0.1"
                                className="admin-input px-3 py-2 text-sm"
                                placeholder="Peso"
                                value={draft.weight}
                                onChange={(event) =>
                                  setOptionDraft(question.id, { ...draft, weight: event.target.value })
                                }
                              />
                              <button
                                type="button"
                                disabled={savingOption || !hasCategories}
                                className="admin-btn-primary px-3 py-2 text-sm font-medium disabled:opacity-60"
                                onClick={() => onCreateOption(question.id)}
                              >
                                Agregar opcion
                              </button>
                            </div>

                            <div className="overflow-hidden rounded-md border border-neutral-200">
                              <table className="min-w-full divide-y divide-neutral-200">
                                <thead className="bg-neutral-100">
                                  <tr>
                                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Categoria</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Opcion</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Peso</th>
                                    <th className="px-3 py-2 text-right text-xs font-semibold uppercase tracking-wide text-neutral-600">Acciones</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-neutral-200">
                                  {question.options.length === 0 ? (
                                    <tr>
                                      <td className="px-3 py-3 text-sm text-neutral-500" colSpan={4}>
                                        Esta pregunta aun no tiene opciones.
                                      </td>
                                    </tr>
                                  ) : (
                                    question.options.map((option) => {
                                      const isEditingOption = editingOption?.id === option.id;

                                      return (
                                        <tr key={option.id}>
                                          <td className="px-3 py-2 text-sm text-neutral-700">
                                            {isEditingOption ? (
                                              <select
                                                className="rounded-md border border-neutral-300 px-2 py-1 text-sm text-black"
                                                value={editingOption.form.categoryId}
                                                onChange={(event) =>
                                                  setEditingOption((prev) =>
                                                    prev
                                                      ? {
                                                          ...prev,
                                                          form: { ...prev.form, categoryId: event.target.value },
                                                        }
                                                      : prev,
                                                  )
                                                }
                                              >
                                                <option value="">Selecciona categoria</option>
                                                {categories.map((category) => (
                                                  <option key={category.id} value={category.id}>
                                                    {category.name}
                                                  </option>
                                                ))}
                                              </select>
                                            ) : (
                                              option.category.name
                                            )}
                                          </td>
                                          <td className="px-3 py-2 text-sm text-neutral-900">
                                            {isEditingOption ? (
                                              <input
                                                className="w-full rounded-md border border-neutral-300 px-2 py-1 text-sm text-black"
                                                value={editingOption.form.text}
                                                onChange={(event) =>
                                                  setEditingOption((prev) =>
                                                    prev
                                                      ? {
                                                          ...prev,
                                                          form: { ...prev.form, text: event.target.value },
                                                        }
                                                      : prev,
                                                  )
                                                }
                                              />
                                            ) : (
                                              option.text
                                            )}
                                          </td>
                                          <td className="px-3 py-2 text-sm text-neutral-700">
                                            {isEditingOption ? (
                                              <input
                                                type="number"
                                                step="0.1"
                                                className="w-24 rounded-md border border-neutral-300 px-2 py-1 text-sm text-black"
                                                value={editingOption.form.weight}
                                                onChange={(event) =>
                                                  setEditingOption((prev) =>
                                                    prev
                                                      ? {
                                                          ...prev,
                                                          form: { ...prev.form, weight: event.target.value },
                                                        }
                                                      : prev,
                                                  )
                                                }
                                              />
                                            ) : (
                                              option.weight
                                            )}
                                          </td>
                                          <td className="px-3 py-2 text-right text-sm">
                                            <div className="inline-flex gap-2">
                                              {isEditingOption ? (
                                                <>
                                                  <button
                                                    type="button"
                                                    disabled={savingOption}
                                                    className="rounded-md border border-neutral-300 px-2 py-1 text-black disabled:opacity-60"
                                                    onClick={onUpdateOption}
                                                  >
                                                    Guardar
                                                  </button>
                                                  <button
                                                    type="button"
                                                    className="rounded-md border border-neutral-300 px-2 py-1 text-black"
                                                    onClick={() => setEditingOption(null)}
                                                  >
                                                    Cancelar
                                                  </button>
                                                </>
                                              ) : (
                                                <button
                                                  type="button"
                                                  className="rounded-md border border-neutral-300 px-2 py-1 text-black"
                                                  onClick={() =>
                                                    setEditingOption({
                                                      id: option.id,
                                                      questionId: question.id,
                                                      form: {
                                                        text: option.text,
                                                        categoryId: String(option.categoryId),
                                                        weight: String(option.weight),
                                                      },
                                                    })
                                                  }
                                                >
                                                  Editar
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                className="rounded-md border border-red-300 px-2 py-1 text-red-700"
                                                onClick={() => onDeleteOption(option.id)}
                                              >
                                                Eliminar
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      );
                                    })
                                  )}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </td>
                      </tr>
                    ) : null}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
