"use client";
import { LogOut } from "lucide-react";

import { useRouter } from "next/navigation";

export function AdminLogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (

    
    <button
      type="button"
      onClick={handleLogout}
      className="admin-btn-secondary flex items-center gap-2 px-3 py-1.5 text-sm" style={{ color: "var(--destructive)" }}
    >
      <LogOut className="mr-1 h-4 w-4" style={{ color: "var(--destructive)" }} />
      Cerrar sesion
    </button>
  );
}
