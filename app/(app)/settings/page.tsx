"use client";
import { useEffect, useRef, useState } from "react";
import { z } from "zod";
import { supabase } from "@/lib/supabase";

const schema = z.object({
  username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,20}$/, "Usuario: 3-20 letras minúsculas, números o _"),
  full_name: z.string().trim().max(60, "El nombre admite hasta 60 caracteres"),
  bio: z.string().trim().max(200, "La biografía admite hasta 200 caracteres"),
});

export default function Settings() {
  const [uid, setUid] = useState(""); const [f, setF] = useState({ username: "", full_name: "", bio: "" });
  const [priv, setPriv] = useState(false); const [avatar, setAvatar] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ t: "err" | "ok"; s: string } | null>(null); const [busy, setBusy] = useState(false);
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => { (async () => {
    const { data: u } = await supabase.auth.getUser(); if (!u.user) return; setUid(u.user.id);
    const { data: p } = await supabase.from("profiles").select("*").eq("id", u.user.id).single();
    if (p) { setF({ username: p.username, full_name: p.full_name ?? "", bio: p.bio ?? "" }); setPriv(p.is_private); setAvatar(p.avatar_url); }
  })(); }, []);

  async function uploadAvatar(file?: File) {
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return setMsg({ t: "err", s: "La foto debe ser JPG, PNG o WEBP." });
    if (file.size > 2 * 1024 * 1024) return setMsg({ t: "err", s: "La foto no puede superar los 2 MB." });
    const path = `${uid}/${crypto.randomUUID()}.${file.type.split("/")[1]}`;
    const { error } = await supabase.storage.from("avatars").upload(path, file, { contentType: file.type });
    if (error) return setMsg({ t: "err", s: "No se pudo subir la foto." });
    const url = supabase.storage.from("avatars").getPublicUrl(path).data.publicUrl;
    const { error: e2 } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", uid);
    if (e2) return setMsg({ t: "err", s: "No se pudo guardar la foto." });
    setAvatar(url); setMsg({ t: "ok", s: "Foto actualizada." });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault(); setMsg(null);
    const r = schema.safeParse(f); if (!r.success) return setMsg({ t: "err", s: r.error.issues[0].message });
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ ...r.data, full_name: r.data.full_name || null, bio: r.data.bio || null, is_private: priv }).eq("id", uid);
    setBusy(false);
    setMsg(error ? { t: "err", s: error.code === "23505" ? "Ese nombre de usuario ya está en uso." : "No se pudieron guardar los cambios." } : { t: "ok", s: "Cambios guardados." });
  }

  return (
    <form onSubmit={save} className="mx-auto max-w-xl space-y-4 rounded-2xl border border-line bg-surface p-5">
      <h1 className="text-xl font-bold">Editar perfil</h1>
      <div className="flex items-center gap-4">
        <div className="size-20 overflow-hidden rounded-full bg-line">{avatar && <img src={avatar} alt="" className="size-full object-cover" />}</div>
        <input ref={ref} type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => uploadAvatar(e.target.files?.[0])} />
        <button type="button" className="btn-ghost" onClick={() => ref.current?.click()}>Cambiar foto</button>
      </div>
      <label className="block space-y-1 text-sm font-medium">Nombre de usuario<input className="input" value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} /></label>
      <label className="block space-y-1 text-sm font-medium">Nombre<input className="input" value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} /></label>
      <label className="block space-y-1 text-sm font-medium">Biografía<textarea className="input" maxLength={200} value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} /></label>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={priv} onChange={(e) => setPriv(e.target.checked)} />Cuenta privada: solo tus seguidores ven tus publicaciones</label>
      {msg && <p role="status" className={`text-sm ${msg.t === "err" ? "text-red-500" : "text-green-600"}`}>{msg.s}</p>}
      <button className="btn" disabled={busy}>{busy ? "Guardando…" : "Guardar cambios"}</button>
    </form>
  );
}
