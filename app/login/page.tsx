"use client";

import { FormEvent, useRef, useState } from "react";
import { Leaf } from "lucide-react";

import Navbar from "@/components/navbar/navbar";

export default function AdminLoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const submitting = useRef(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (submitting.current) {
      return;
    }

    submitting.current = true;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username,
          password,
        }),
      });

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;

        throw new Error(
          body?.error ?? "No se pudo iniciar sesión"
        );
      }

      window.location.replace("/admin");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "No se pudo iniciar sesión"
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar />

      <main
        className="flex min-h-[calc(100vh-64px)] items-center justify-center px-4 py-10"
        style={{
          background:
            "linear-gradient(to bottom, #F7F6F2, #EEF0EC)",
        }}
      >
        <form
          onSubmit={onSubmit}
          className="w-full max-w-md rounded-3xl border p-5 shadow-2xl sm:rounded-[28px] sm:p-8"
          style={{
            background: "var(--surface)",
            borderColor: "var(--border)",
          }}
        >
          {/* Logo */}
          <div className="mb-6 flex justify-center">
            <div className="relative">
              <div
                className="flex h-20 w-20 items-center justify-center rounded-3xl shadow-lg"
                style={{
                  background:
                    "linear-gradient(135deg, var(--primary-dark), var(--primary))",
                }}
              >
                <Leaf className="h-9 w-9 text-white" />
              </div>

              <div
                className="absolute -right-1 -top-1 h-5 w-5 rounded-full border-2 border-white"
                style={{
                  backgroundColor: "#C9A227",
                }}
              />
            </div>
          </div>

          {/* Encabezado */}
          <div className="mb-8 text-center">
            <p
              className="mb-3 text-xs font-medium uppercase tracking-[0.25em]"
              style={{ color: "#C9A227" }}
            >
              Monasterio Khabsz
            </p>

            <h1
              className="text-4xl leading-none sm:text-5xl"
              style={{
                fontFamily: "var(--font-display)",
                color: "var(--primary-dark)",
              }}
            >
              Bienvenido
            </h1>

            <p
              className="mt-4 text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Accede a tu espacio de administrador
            </p>
          </div>

          {/* Usuario */}
          <div className="mb-5">
            <label className="mb-2 block text-sm font-medium">
              Usuario
            </label>

            <input
              type="text"
              required
              placeholder="nombre de usuario"
              value={username}
              onChange={(event) =>
                setUsername(event.target.value)
              }
              className="admin-input w-full rounded-xl px-4 py-3"
            />
          </div>

          {/* Contraseña */}
          <div className="mb-6">
            <label className="mb-2 block text-sm font-medium">
              Contraseña
            </label>

            <input
              type="password"
              required
              placeholder="••••••••"
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
              className="admin-input w-full rounded-xl px-4 py-3"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-600">
              {error}
            </div>
          )}

          {/* Botón */}
          <button
            type="submit"
            disabled={loading}
            className="admin-btn-primary w-full rounded-xl py-3 text-sm font-medium shadow-md disabled:opacity-60"
          >
            {loading
              ? "Ingresando..."
              : "Iniciar Sesión"}
          </button>

          {/* Frase */}
          <p
            className="mt-6 text-center text-xs italic"
            style={{
              color: "var(--text-secondary)",
            }}
          >
            "El silencio es el lenguaje de Dios"
          </p>
        </form>
      </main>
    </>
  );
}