"use client";

import { FormEvent, useState } from "react";
import type { Category, CategoryPayload } from "@/types/category";
 import {Tag} from "lucide-react";

type CategoriasClientProps = {
  initialCategories: Category[];
};

type CategoryFormState = {
  name: string;
  description: string;
};

const emptyForm: CategoryFormState = { name: "", description: "" };

export function CategoriasClient({ initialCategories }: CategoriasClientProps) {
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<CategoryFormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  async function loadCategories() {
    setError(null);

    try {
      const response = await fetch("/api/admin/categorias", { cache: "no-store" });

      if (!response.ok) {
        throw new Error("No fue posible cargar las categorias");
      }

      const data = (await response.json()) as Category[];
      setCategories(data);
    } catch {
      setError("No fue posible cargar las categorias");
    }
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);

    const payload: CategoryPayload = {
      name: form.name.trim(),
      description: form.description.trim(),
    };

    if (!payload.name || !payload.description) {
      setError("Debes completar nombre y descripcion");
      setSaving(false);
      return;
    }

    try {
      const endpoint = editingId ? `/api/admin/categorias/${editingId}` : "/api/admin/categorias";
      const method = editingId ? "PUT" : "POST";

      const response = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "Error guardando la categoria");
      }

      setForm(emptyForm);
      setEditingId(null);
      setShowForm(false);
      await loadCategories();
    } catch (submitError) {
      const message = submitError instanceof Error ? submitError.message : "Error guardando la categoria";
      setError(message);
    } finally {
      setSaving(false);
    }
  }

  async function onDelete(id: number) {
    const confirmed = window.confirm("Deseas eliminar esta categoria?");
    if (!confirmed) {
      return;
    }

    setError(null);

    try {
      const response = await fetch(`/api/admin/categorias/${id}`, { method: "DELETE" });

      if (!response.ok) {
        throw new Error("No fue posible eliminar la categoria");
      }

      if (editingId === id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadCategories();
    } catch {
      setError("No fue posible eliminar la categoria");
    }
  }

  function onEdit(category: Category) {
    setEditingId(category.id);
    setForm({ name: category.name, description: category.description });
    setError(null);
    setShowForm(true);
  }

  return (
    <section className="space-y-8">
      <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
        <h1 className="flex items-center gap-2 text-2xl font-semibold sm:text-4xl"><Tag className="h-6 w-6 shrink-0 sm:h-8 sm:w-8" /> Categorias</h1>
        {!showForm && !editingId ? (
          <button type="button" onClick={() => setShowForm(true)} className="admin-btn-primary min-h-11 px-4 py-2 text-sm font-medium">
            + Agregar
          </button>
        ) : null}
      </div>
      <p style={{ color: "var(--text-secondary)" }}>Crea, actualiza y elimina las categorias del cuestionario.</p>

      {showForm || editingId ? (
      <form onSubmit={onSubmit} className="admin-card space-y-4 p-4 sm:p-6">
        <h2 className="text-2xl font-semibold">{editingId ? "Editar categoria" : "Nueva categoria"}</h2>
        <input
          className="admin-input w-full px-4 py-3"
          placeholder="Nombre"
          value={form.name}
          onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
        />
        <textarea
          className="admin-input min-h-24 w-full px-4 py-3"
          placeholder="Descripcion"
          value={form.description}
          onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
        />
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={saving}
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
            onClick={loadCategories}
            className="admin-btn-secondary px-4 py-2 text-sm"
          >
            Recargar
          </button>
        </div>
      </form>
      ) : null}

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="admin-card overflow-hidden">
        <div className="overflow-x-auto">
        <table className="admin-table divide-y" style={{ borderColor: "var(--border)" }}>
          <thead style={{ background: "var(--background-secondary)" }}>
            <tr>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">ID</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Nombre</th>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-neutral-600">Descripcion</th>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-neutral-600">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200">
            {categories.length === 0 ? (
              <tr>
                <td className="px-4 py-4 text-sm text-neutral-500" colSpan={4}>
                  No hay categorias registradas.
                </td>
              </tr>
            ) : (
              categories.map((category) => (
                <tr key={category.id}>
                  <td className="px-4 py-3 text-sm text-neutral-700">{category.id}</td>
                  <td className="px-4 py-3 text-sm font-medium text-neutral-900">{category.name}</td>
                  <td className="px-4 py-3 text-sm text-neutral-700">{category.description}</td>
                  <td className="px-4 py-3 text-right text-sm">
                    <div className="inline-flex gap-2">
                      <button
                        type="button"
                        className="admin-btn-secondary px-3 py-1.5"
                        onClick={() => onEdit(category)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="rounded-full px-3 py-1.5"
                        style={{ border: "1px solid var(--error)", color: "var(--error)" }}
                        onClick={() => onDelete(category.id)}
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
