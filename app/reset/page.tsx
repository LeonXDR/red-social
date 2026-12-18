"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function Reset() {
  const router = useRouter();
  const [pw, setPw] = useState(""); const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw.length < 8) return setMsg("La contraseña necesita al menos 8 caracteres.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: pw });
    setBusy(false);
    if (error) setMsg("El enlace expiró. Solicita uno nuevo desde el inicio de sesión.");
    else router.replace("/");
  }
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-surface p-6">
        <h1 className="text-xl font-bold">Elige una contraseña nueva</h1>
        <input className="input" type="password" autoComplete="new-password" placeholder="Nueva contraseña" value={pw} onChange={(e) => setPw(e.target.value)} />
        {msg && <p className="text-sm text-red-500">{msg}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Guardando…" : "Guardar contraseña"}</button>
      </form>
    </main>
  );
}
