"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();

  async function logout() {
    await fetch("/auth/logout", { method: "POST", cache: "no-store" }).catch(
      () => {},
    );
    const { createClient } = await import("@/lib/supabase/client");
    await createClient()
      .auth.signOut()
      .catch(() => {});

    Object.keys(localStorage).forEach((key) => {
      if (
        key.startsWith("sb-") ||
        key.includes("supabase") ||
        key.includes("auth-token")
      ) {
        localStorage.removeItem(key);
      }
    });
    sessionStorage.clear();
    router.replace("/login");
    router.refresh();
  }

  return (
    <button className="global-logout" type="button" onClick={logout}>
      <LogOut size={15} />
      <span>Log out</span>
    </button>
  );
}
