"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { z } from "zod";
import { supabase } from "@/lib/supabase";

const email = z.string().trim().email("Correo no válido");
const password = z.string().min(8, "La contraseña necesita al menos 8 caracteres");
const username = z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, "Usuario: 3-20 letras minúsculas, números o _");

export default function Login() {
  const router = useRouter();
  const [mode, setMode] = useState<"in" | "up" | "reset">("in");
  const [f, setF] = useState({ email: "", password: "", username: "" });
  const [msg, setMsg] = useState<{ t: "err" | "ok"; s: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const schema = z.object({
      email,
      password: mode === "reset" ? z.string() : password,
      username: mode === "up" ? username : z.string(),
    });
    const parsed = schema.safeParse(f);
    if (!parsed.success) return setMsg({ t: "err", s: parsed.error.issues[0].message });
    setBusy(true);
    const d = parsed.data;
    if (mode === "in") {
      const { error } = await supabase.auth.signInWithPassword({ email: d.email, password: d.password });
      if (error) setMsg({ t: "err", s: "Correo o contraseña incorrectos." });
      else { router.replace("/"); router.refresh(); }
    } else if (mode === "up") {
      const { data: taken } = await supabase.from("profiles").select("id").eq("username", d.username).maybeSingle();
      if (taken) { setBusy(false); return setMsg({ t: "err", s: "Ese nombre de usuario ya está en uso." }); }
      const { data, error } = await supabase.auth.signUp({ email: d.email, password: d.password, options: { data: { username: d.username } } });
      if (error) setMsg({ t: "err", s: error.message });
      else if (data.session) { router.replace("/"); router.refresh(); }
      else setMsg({ t: "ok", s: "Cuenta creada. Revisa tu correo para confirmarla y luego inicia sesión." });
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(d.email, { redirectTo: `${location.origin}/reset` });
      setMsg(error ? { t: "err", s: error.message } : { t: "ok", s: "Si el correo existe, recibirás un enlace para cambiar tu contraseña." });
    }
    setBusy(false);
  }

  return (
    <main className="grid min-h-screen place-items-center p-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-line bg-surface p-6 shadow-xl">
        <h1 className="text-3xl font-extrabold tracking-tight text-brand">SOCIALIX</h1>
        <p className="text-sm text-mute">{mode === "in" ? "Inicia sesión para ver lo que publican tus amigos." : mode === "up" ? "Crea tu cuenta en menos de un minuto." : "Te enviaremos un enlace para elegir una contraseña nueva."}</p>
        {mode === "up" && <input className="input" placeholder="Nombre de usuario" autoComplete="username" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} />}
        <input className="input" type="email" placeholder="Correo" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        {mode !== "reset" && <input className="input" type="password" placeholder="Contraseña" autoComplete={mode === "in" ? "current-password" : "new-password"} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />}
        {msg && <p role="status" className={`text-sm ${msg.t === "err" ? "text-red-500" : "text-green-600"}`}>{msg.s}</p>}
        <button className="btn w-full" disabled={busy}>{busy ? "Un momento…" : mode === "in" ? "Entrar" : mode === "up" ? "Crear cuenta" : "Enviar enlace"}</button>
        <div className="flex justify-between text-sm text-mute">
          <button type="button" className="hover:text-ink" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>{mode === "in" ? "Crear cuenta" : "Ya tengo cuenta"}</button>
          {mode === "in" && <button type="button" className="hover:text-ink" onClick={() => { setMode("reset"); setMsg(null); }}>Olvidé mi contraseña</button>}
        </div>
      </form>
    </main>
  );
}
