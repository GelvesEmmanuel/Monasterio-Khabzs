"use client";

import { FormEvent, useState } from "react";
import type { CategorySummary } from "@/types/category";
import type { Option, OptionPayload } from "@/types/option";
import type { Question } from "@/types/question";
import {List} from "lucide-react";

type OptionsClientProps = {
  initialCategories: CategorySummary[];
  initialQuestions: (Question & { category: CategorySummary })[];
  initialOptions: Option[]; 
};

type OptionFormState = {
  text: string;
  ordinalValue: string;
  questionId: string;
};

const emptyForm: OptionFormState = {
  text: "",
  ordinalValue: "3",
  questionId: "",
};

export function OptionsClient({ initialCategories, initialQuestions, initialOptions }: OptionsClientProps) {
  const [categories] = useState<CategorySummary[]>(initialCategories);
  const [questions] = useState(initialQuestions);
  const [options, setOptions] = useState<Option[]>(initialOptions);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<OptionFormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filterQuestionId, setFilterQuestionId] = useState<string>("");
  const [filterCategoryId, setFilterCategoryId] = useState<string>("");

  const hasQuestions = questions.length > 0;
  const currentQuestion = questions.find((question) => String(question.id) === form.questionId);

  async function loadOptions(questionId?: string, categoryId?: string) {
    setError(null);

    const selectedQuestionId = questionId ?? filterQuestionId;
    const selectedCategoryId = categoryId ?? filterCategoryId;
    const params = new URLSearchParams();

    if (selectedQuestionId) {
      params.set("questionId", selectedQuestionId);
    }

    if (selectedCategoryId) {
      params.set("categoryId", selectedCategoryId);
    }

    const query = params.toString() ? `?${params.toString()}` : "";

    try {
      const response = await fetch(`/api/admin/opciones${query}`, { cache: "no-store" });

      if (!response.ok) {
        throw new Error("No fue posible cargar las opciones");
      }

      const data = (await response.json()) as Option[];
      setOptions(data);
    } catch {
      setError("No fue posible cargar las opciones");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const payload: OptionPayload = {
      text: form.text.trim(),
      questionId: Number(form.questionId),
      ordinalValue: Number(form.ordinalValue),
    };

    if (
      !payload.text ||
      !Number.isInteger(payload.questionId) ||
      !Number.isInteger(payload.ordinalValue) ||
      payload.ordinalValue < 1 ||
      payload.ordinalValue > 5
    ) {
      setError("Completa el texto, selecciona una pregunta y un valor Likert entre 1 y 5");
      setSaving(false);
      return;
    }

    try {
      const endpoint = editingId ? `/api/admin/opciones/${editingId}` : "/api/admin/opciones";
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Error guardando la opcion");
      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadOptions();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Error guardando la opcion";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  function onEdit(option: Option) {
    setEditingId(option.id);
    setForm({
      text: option.text,
      ordinalValue: String(option.ordinalValue),
      questionId: String(option.questionId),
    });
    setError(null);
    setShowForm(true);
  }

  async function onDelete(id: number) {
    const confirmed = window.confirm("Deseas eliminar esta opcion?");

    if (!confirmed) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/admin/opciones/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("No fue posible eliminar la opcion");
      }

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadOptions();
    } catch {
      setError("No fue posible eliminar la opcion");
    }
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-4xl"><List className="h-6 w-6 shrink-0 sm:h-8 sm:w-8" /> Opciones</h1>
        {!showForm && !editingId ? (
          <button type="button" onClick={() => setShowForm(true)} className="admin-btn-primary min-h-11 px-4 py-2 text-sm font-medium">
            + Agregar
          </button>
        ) : null}
      </div>
      <p style={{ color: "var(--text-secondary)" }}>Crea, actualiza y elimina opciones del cuestionario.</p>

      {showForm || editingId ? (
      <form onSubmit={onSubmit} className="admin-card space-y-4 p-4 sm:p-6">
        <h2 className="text-2xl font-semibold">{editingId ? "Editar opcion" : "Nueva opcion"}</h2>

        <select
          className="admin-input w-full px-4 py-3"
          value={form.questionId}
          onChange={(event) => setForm((prev) => ({ ...prev, questionId: event.target.value }))}
          disabled={!hasQuestions}
        >
          <option value="">Selecciona una pregunta</option>
          {questions.map((question) => (
            <option key={question.id} value={question.id}>
              {question.text}
            </option>
          ))}
        </select>

        {currentQuestion ? (
          <p className="text-xs text-neutral-500">
            Pregunta: {currentQuestion.text} · {currentQuestion.category.name} · peso {currentQuestion.weight.toFixed(1)}
          </p>
        ) : null}

        <input
          className="admin-input w-full px-4 py-3"
          placeholder="Texto de la opcion"
          value={form.text}
          onChange={(event) => setForm((prev) => ({ ...prev, text: event.target.value }))}
        />

        <label className="block space-y-2 text-sm">
          <span>Valor ordinal de la respuesta (1 a 5)</span>
          <select
            className="admin-input w-full px-4 py-3"
            value={form.ordinalValue}
            onChange={(event) => setForm((prev) => ({ ...prev, ordinalValue: event.target.value }))}
          >
            {[1, 2, 3, 4, 5].map((value) => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving || !hasQuestions}
            className="admin-btn-primary px-5 py-2 text-sm font-medium disabled:opacity-60"
          >
            {saving ? "Guardando..." : editingId ? "Actualizar" : "Crear"}
          </button>

          {editingId ? (
            <button
              type="button"
              className="admin-btn-secondary px-4 py-2 text-sm"
              onClick={() => {
                setEditingId(null);
                setForm(emptyForm);
                setError(null);
                setShowForm(false);
              }}
            >
              Cancelar
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => loadOptions()}
            className="admin-btn-secondary px-4 py-2 text-sm"
          >
            Recargar
          </button>
        </div>

        {!hasQuestions ? <p className="text-sm text-amber-700">Primero debes crear al menos una pregunta.</p> : null}
      </form>
      ) : null}

      <div className="admin-card p-6">
        <label className="mb-2 block text-sm font-medium text-neutral-700">Filtrar opciones</label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <select
            className="admin-input w-full px-4 py-3"
            value={filterQuestionId}
            onChange={(event) => setFilterQuestionId(event.target.value)}
          >
            <option value="">Todas las preguntas</option>
            {questions.map((question) => (
              <option key={question.id} value={question.id}>
                {question.text}
              </option>
            ))}
          </select>
          <select
            className="admin-input w-full px-4 py-3"
            value={filterCategoryId}
            onChange={(event) => setFilterCategoryId(event.target.value)}
          >
            <option value="">Todas las categorias</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => loadOptions(filterQuestionId, filterCategoryId)}
            className="admin-btn-secondary min-h-11 px-4 py-2 text-sm"
          >
            Aplicar
          </button>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
        <table className="admin-table divide-y" style={{ borderColor: "var(--border)" }}>
          <thead style={{ background: "var(--background-secondary)" }}>
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Pregunta</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Categoria</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Peso</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Opcion</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Valor Likert</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-neutral-600">Acciones</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-200">
            {options.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-sm text-neutral-500" colSpan={7}>
                  No hay opciones registradas.
                </td>
              </tr>
            ) : (
              options.map((option) => (
                <tr key={option.id}>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.id}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.question.text}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.question.category.name}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.question.weight.toFixed(1)}</td>
                  <td className="px-4 py-3 text-sm font-medium text-neutral-900">{option.text}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.ordinalValue}</td>
                  <td className="px-4 py-3 text-right text-sm">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        className="rounded-md border border-neutral-300 px-3 py-1.5 text-gray-900"
                        onClick={() => onEdit(option)}
                      >
                        Editar
                      </button>

                      <button
                        type="button"
                        className="rounded-md border border-red-300 px-3 py-1.5 text-red-700"
                        onClick={() => onDelete(option.id)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>
      </div>
    </section>
  );
}
