"use client";

import { FormEvent, useMemo, useState } from "react";
import type { CategorySummary } from "@/types/category";
import type { Option, OptionPayload } from "@/types/option";
import type { Question } from "@/types/question";
import {List} from "lucide-react";

type OptionsClientProps = {
  initialCategories: CategorySummary[];
  initialQuestions: Question[];
  initialOptions: Option[]; 
};

type OptionFormState = {
  text: string;
  weight: string;
  questionId: string;
  categoryId: string;
};

const emptyForm: OptionFormState = {
  text: "",
  weight: "",
  questionId: "",
  categoryId: "",
};

export function OptionsClient({ initialCategories, initialQuestions, initialOptions }: OptionsClientProps) {
  const [categories] = useState<CategorySummary[]>(initialCategories);
  const [questions] = useState<Question[]>(initialQuestions);
  const [options, setOptions] = useState<Option[]>(initialOptions);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<OptionFormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [filterQuestionId, setFilterQuestionId] = useState<string>("");
  const [filterCategoryId, setFilterCategoryId] = useState<string>("");

  const hasQuestions = questions.length > 0;
  const hasCategories = categories.length > 0;
  const currentQuestion = useMemo(
    () => questions.find((question) => String(question.id) === form.questionId),
    [questions, form.questionId],
  );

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
      categoryId: Number(form.categoryId),
      weight: Number(form.weight),
    };

    if (!payload.text || !Number.isInteger(payload.questionId) || !Number.isInteger(payload.categoryId) || Number.isNaN(payload.weight)) {
      setError("Debes completar texto, pregunta, categoria y peso validos");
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
      weight: String(option.weight),
      questionId: String(option.questionId),
      categoryId: String(option.categoryId),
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
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-4xl font-semibold flex"> <List/> Opciones</h1>
        {!showForm && !editingId ? (
          <button type="button" onClick={() => setShowForm(true)} className="admin-btn-primary px-4 py-2 text-sm font-medium">
            + Agregar
          </button>
        ) : null}
      </div>
      <p style={{ color: "var(--text-secondary)" }}>Crea, actualiza y elimina opciones del cuestionario.</p>

      {showForm || editingId ? (
      <form onSubmit={onSubmit} className="admin-card space-y-4 p-6">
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
          <p className="text-xs text-neutral-500">Pregunta seleccionada: {currentQuestion.text}</p>
        ) : null}

        <select
          className="admin-input w-full px-4 py-3"
          value={form.categoryId}
          onChange={(event) => setForm((prev) => ({ ...prev, categoryId: event.target.value }))}
          disabled={!hasCategories}
        >
          <option value="">Selecciona una categoria</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <input
          className="admin-input w-full px-4 py-3"
          placeholder="Texto de la opcion"
          value={form.text}
          onChange={(event) => setForm((prev) => ({ ...prev, text: event.target.value }))}
        />

        <input
          type="number"
          step="0.1"
          className="admin-input w-full px-4 py-3"
          placeholder="Peso"
          value={form.weight}
          onChange={(event) => setForm((prev) => ({ ...prev, weight: event.target.value }))}
        />

        <div className="flex gap-2">
          <button
            type="submit"
            disabled={saving || !hasQuestions || !hasCategories}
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
        {!hasCategories ? <p className="text-sm text-amber-700">Primero debes crear al menos una categoria.</p> : null}
      </form>
      ) : null}

      <div className="admin-card p-6">
        <label className="mb-2 block text-sm font-medium text-neutral-700">Filtrar opciones</label>
        <div className="flex gap-2">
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
            className="admin-btn-secondary px-4 py-2 text-sm"
          >
            Aplicar
          </button>
        </div>
      </div>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="admin-card overflow-hidden">
        <table className="admin-table min-w-full divide-y" style={{ borderColor: "var(--border)" }}>
          <thead style={{ background: "var(--background-secondary)" }}>
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Categoria</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Pregunta</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Opcion</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Peso</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-neutral-600">Acciones</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-neutral-200">
            {options.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-sm text-neutral-500" colSpan={6}>
                  No hay opciones registradas.
                </td>
              </tr>
            ) : (
              options.map((option) => (
                <tr key={option.id}>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.id}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.category.name}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.question.text}</td>
                  <td className="px-4 py-3 text-sm font-medium text-neutral-900">{option.text}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{option.weight}</td>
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
    </section>
  );
}
