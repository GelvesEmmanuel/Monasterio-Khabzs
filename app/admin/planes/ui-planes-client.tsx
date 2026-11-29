"use client";

import { FormEvent, useState } from "react";
import type { CategorySummary } from "@/types/category";
import type { SpiritualPlan, SpiritualPlanPayload } from "@/types/spiritualPlan";
import  {BookOpen} from "lucide-react";
type PlansClientProps = {
  initialCategories: CategorySummary[];
  initialPlans: SpiritualPlan[];
};

type PlanFormState = {
  title: string;
  description: string;
  categoryId: string;
  pdfUrl: string;
  coverImage: string;
};

const emptyForm: PlanFormState = {
  title: "",
  description: "",
  categoryId: "",
  pdfUrl: "",
  coverImage: "",
};

export function PlansClient({ initialCategories, initialPlans }: PlansClientProps) {
  const [categories] = useState<CategorySummary[]>(initialCategories);
  const [plans, setPlans] = useState<SpiritualPlan[]>(initialPlans);
  const [form, setForm] = useState<PlanFormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [editingPlanId, setEditingPlanId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [filterCategoryId, setFilterCategoryId] = useState<string>("");
  const [showForm, setShowForm] = useState(false);

  const hasCategories = categories.length > 0;

  async function loadPlans(categoryId?: string) {
    setError(null);
    const selectedCategoryId = categoryId ?? filterCategoryId;
    const query = selectedCategoryId ? `?categoryId=${selectedCategoryId}` : "";

    try {
      const response = await fetch(`/api/admin/planes${query}`, { cache: "no-store" });

      if (!response.ok) {
        throw new Error("Error al cargar planes");
      }

      const data = (await response.json()) as SpiritualPlan[];
      setPlans(data);
    } catch {
      setError("Error al cargar planes");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const payload: SpiritualPlanPayload = {
      title: form.title.trim(),
      description: form.description.trim() || undefined,
      categoryId: form.categoryId === "maintenance" ? null : Number(form.categoryId),
      pdfUrl: form.pdfUrl.trim(),
      coverImage: form.coverImage.trim() || undefined,
    };

    if (
      !payload.title ||
      !payload.pdfUrl ||
      (payload.categoryId !== null &&
        (!Number.isInteger(payload.categoryId) || payload.categoryId <= 0))
    ) {
      setError("title, pdfUrl y categoryId son obligatorios");
      setSaving(false);
      return;
    }

    try {
      const endpoint = editingPlanId ? `/api/admin/planes/${editingPlanId}` : "/api/admin/planes";
      const method = editingPlanId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Error al guardar el plan");
      }

      setForm(emptyForm);
      setEditingPlanId(null);
      setShowForm(false);
      await loadPlans();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Error al guardar el plan";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  function onEdit(plan: SpiritualPlan) {
    setEditingPlanId(plan.id);
    setForm({
      title: plan.title,
      description: plan.description ?? "",
      categoryId: plan.categoryId === null ? "maintenance" : String(plan.categoryId),
      pdfUrl: plan.pdfUrl,
      coverImage: plan.coverImage ?? "",
    });
    setError(null);
    setShowForm(true);
  }

  async function onDelete(planId: number) {
    const confirmed = window.confirm("Deseas eliminar este plan?");
    if (!confirmed) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/admin/planes/${planId}`, { method: "DELETE" });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error || "Error al eliminar el plan");
      }

      if (editingPlanId === planId) {
        setEditingPlanId(null);
        setForm(emptyForm);
      }

      await loadPlans();
    } catch {
      setError("Error al eliminar el plan");
    }
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-4xl"><BookOpen className="h-6 w-6 shrink-0 sm:h-8 sm:w-8" /> Planes espirituales</h1>
        {!showForm && !editingPlanId ? (
          <button type="button" onClick={() => setShowForm(true)} className="admin-btn-primary min-h-11 px-4 py-2 text-sm font-medium">
            + Agregar
          </button>
        ) : null}
      </div>
      <p style={{ color: "var(--text-secondary)" }}>
        Crea planes espirituales por categoria o un plan de mantenimiento sin categoria.
      </p>

      {showForm || editingPlanId ? (
      <form onSubmit={onSubmit} className="admin-card space-y-4 p-4 sm:p-6">
        <h2 className="text-2xl font-semibold">{editingPlanId ? "Editar plan" : "Nuevo plan"}</h2>

        <select
          className="admin-input w-full px-4 py-3"
          value={form.categoryId}
          onChange={(event) => setForm((prev) => ({ ...prev, categoryId: event.target.value }))}
        >
          <option value="">Selecciona una categoria</option>
          <option value="maintenance">Plan de mantenimiento (sin categoria)</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>

        <input
          className="admin-input w-full px-4 py-3"
          placeholder="Titulo"
          value={form.title}
          onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
        />

        <textarea
          className="admin-input min-h-24 w-full px-4 py-3"
          placeholder="Descripcion"
          value={form.description}
          onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
        />

        <input
          className="admin-input w-full px-4 py-3"
          placeholder="URL del PDF"
          value={form.pdfUrl}
          onChange={(event) => setForm((prev) => ({ ...prev, pdfUrl: event.target.value }))}
        />

        <input
          className="admin-input w-full px-4 py-3"
          placeholder="URL de imagen de portada (opcional)"
          value={form.coverImage}
          onChange={(event) => setForm((prev) => ({ ...prev, coverImage: event.target.value }))}
        />

        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving || (!hasCategories && form.categoryId !== "maintenance")}
            className="admin-btn-primary px-5 py-2 text-sm font-medium disabled:opacity-60"
          >
            {saving ? "Guardando..." : editingPlanId ? "Actualizar" : "Crear"}
          </button>

          {editingPlanId ? (
            <button
              type="button"
              className="admin-btn-secondary px-4 py-2 text-sm"
              onClick={() => {
                setEditingPlanId(null);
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
            onClick={() => loadPlans()}
            className="admin-btn-secondary px-4 py-2 text-sm"
          >
            Recargar
          </button>
        </div>

        {!hasCategories && form.categoryId !== "maintenance" ? (
          <p className="text-sm text-amber-700">Primero debes crear al menos una categoria.</p>
        ) : null}
      </form>
      ) : null}

      <div className="admin-card p-6">
        <label className="mb-2 block text-sm font-medium text-neutral-700">Filtrar por categoria</label>
        <div className="flex flex-col gap-2 sm:flex-row">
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
            onClick={() => loadPlans(filterCategoryId)}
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
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Titulo</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Categoria</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">PDF</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-neutral-600">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {plans.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-sm text-neutral-500" colSpan={5}>
                  No hay planes registrados.
                </td>
              </tr>
            ) : (
              plans.map((plan) => (
                <tr key={plan.id}>
                  <td className="px-4 py-3 text-sm text-neutral-700">{plan.id}</td>
                  <td className="px-4 py-3 text-sm font-medium text-neutral-900">{plan.title}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">
                    {plan.category?.name ?? "Plan de mantenimiento"}
                  </td>
                  <td className="px-4 py-3 text-sm text-neutral-700">
                    <a href={plan.pdfUrl} target="_blank" rel="noreferrer" className="text-blue-700 underline">
                      Ver PDF
                    </a>
                  </td>
                  <td className="px-4 py-3 text-right text-sm">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        className="rounded-md border border-neutral-300 px-3 py-1.5 text-gray-900"
                        onClick={() => onEdit(plan)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="rounded-md border border-red-300 px-3 py-1.5 text-red-700"
                        onClick={() => onDelete(plan.id)}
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
