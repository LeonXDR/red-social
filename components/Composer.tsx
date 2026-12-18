"use client";
import { useRef, useState } from "react";
import { ImagePlus } from "lucide-react";
import { supabase } from "@/lib/supabase";

const OK = ["image/jpeg", "image/png", "image/webp", "image/gif", "video/mp4", "video/webm"];
const MAX = 50 * 1024 * 1024;

export default function Composer({ userId, onPosted }: { userId: string; onPosted: () => void }) {
  const [text, setText] = useState(""); const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ t: "err" | "ok"; s: string } | null>(null);
  const ref = useRef<HTMLInputElement>(null);

  function pick(f?: File) {
    if (!f) return;
    if (!OK.includes(f.type)) return setMsg({ t: "err", s: "Formato no permitido. Usa JPG, PNG, WEBP, GIF, MP4 o WEBM." });
    if (f.size > MAX) return setMsg({ t: "err", s: "El archivo supera los 50 MB." });
    setMsg(null); setFile(f);
  }

  async function publish() {
    const content = text.trim();
    if (!content && !file) return setMsg({ t: "err", s: "Escribe algo o adjunta una foto o video." });
    setBusy(true); setMsg(null);
    let media_url: string | null = null; let media_type: string | null = null;
    if (file) {
      const path = `${userId}/${crypto.randomUUID()}.${file.name.split(".").pop()?.toLowerCase()}`;
      const { error } = await supabase.storage.from("media").upload(path, file, { contentType: file.type });
      if (error) { setBusy(false); return setMsg({ t: "err", s: "No se pudo subir el archivo. Inténtalo de nuevo." }); }
      media_url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
      media_type = file.type.startsWith("video") ? "video" : "image";
    }
    const hashtags = [...new Set((content.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.slice(1).toLowerCase()))];
    const { error } = await supabase.from("posts").insert({ author_id: userId, content: content || null, media_url, media_type, hashtags });
    setBusy(false);
    if (error) { console.error("insert post:", error); return setMsg({ t: "err", s: `No se pudo publicar: ${error.message}` }); }
    setText(""); setFile(null); setMsg({ t: "ok", s: "Publicado." }); onPosted();
  }

  return (
    <div className="card space-y-3 p-5">
      <textarea className="input min-h-24 resize-none !rounded-2xl !p-4 text-[15px]" maxLength={2000} placeholder="¿Qué quieres compartir? Usa #hashtags" value={text} onChange={(e) => setText(e.target.value)} />
      {file && <p className="truncate text-sm text-mute">Adjunto: {file.name}</p>}
      {msg && <p role="status" className={`text-sm ${msg.t === "err" ? "text-red-500" : "text-green-600"}`}>{msg.s}</p>}
      <div className="flex items-center justify-between">
        <input ref={ref} type="file" hidden accept={OK.join(",")} onChange={(e) => pick(e.target.files?.[0])} />
        <button type="button" className="btn-ghost" onClick={() => ref.current?.click()}><ImagePlus size={18} />Foto o video</button>
        <button className="btn" onClick={publish} disabled={busy}>{busy ? "Publicando…" : "Publicar"}</button>
      </div>
    </div>
  );
}
