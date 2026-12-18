"use client";
import Link from "next/link";
import { useState } from "react";
import { Heart, MessageCircle, Share2, Trash2, Pencil } from "lucide-react";
import { supabase } from "@/lib/supabase";

export type Post = {
  id: string; author_id: string; content: string | null; media_url: string | null; media_type: "image" | "video" | null; created_at: string;
  profiles: { username: string; avatar_url: string | null };
  likes: { user_id: string }[]; comments: { count: number }[];
};
type Comment = { id: string; content: string; author_id: string; profiles: { username: string } };

export default function PostCard({ post, me, onChange }: { post: Post; me: string; onChange: () => void }) {
  const [likes, setLikes] = useState(post.likes.length);
  const [liked, setLiked] = useState(post.likes.some((l) => l.user_id === me));
  const [open, setOpen] = useState(false); const [comments, setComments] = useState<Comment[]>([]);
  const [count, setCount] = useState(post.comments[0]?.count ?? 0); const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState(false); const [text, setText] = useState(post.content ?? "");
  const [note, setNote] = useState("");
  const mine = post.author_id === me;

  async function toggleLike() {
    const was = liked; setLiked(!was); setLikes((n) => n + (was ? -1 : 1));
    const { error } = was
      ? await supabase.from("likes").delete().match({ post_id: post.id, user_id: me })
      : await supabase.from("likes").insert({ post_id: post.id, user_id: me });
    if (error) { setLiked(was); setLikes((n) => n + (was ? 1 : -1)); setNote("No se pudo actualizar el Me gusta."); }
  }
  async function loadComments() {
    const next = !open; setOpen(next);
    if (next) {
      const { data } = await supabase.from("comments").select("id,content,author_id,profiles(username)").eq("post_id", post.id).order("created_at");
      setComments((data as unknown as Comment[]) ?? []);
    }
  }
  async function addComment(e: React.FormEvent) {
    e.preventDefault();
    const content = draft.trim(); if (!content) return;
    const { data, error } = await supabase.from("comments").insert({ post_id: post.id, author_id: me, content }).select("id,content,author_id,profiles(username)").single();
    if (error) return setNote("No se pudo enviar el comentario.");
    setComments((c) => [...c, data as unknown as Comment]); setCount((n) => n + 1); setDraft("");
  }
  async function remove() {
    if (!confirm("¿Eliminar esta publicación? No se puede deshacer.")) return;
    const { error } = await supabase.from("posts").delete().eq("id", post.id);
    if (error) setNote("No se pudo eliminar."); else onChange();
  }
  async function saveEdit() {
    const content = text.trim();
    if (!content && !post.media_url) return setNote("El texto no puede quedar vacío.");
    const hashtags = [...new Set((content.match(/#[\p{L}\p{N}_]+/gu) ?? []).map((h) => h.slice(1).toLowerCase()))];
    const { error } = await supabase.from("posts").update({ content: content || null, hashtags }).eq("id", post.id);
    if (error) return setNote("No se pudo guardar el cambio.");
    setEditing(false); onChange();
  }
  async function share() {
    const url = `${location.origin}/u/${post.profiles.username}`;
    if (navigator.share) { try { await navigator.share({ title: "SOCIALIX", url }); } catch {} }
    else { await navigator.clipboard.writeText(url); setNote("Enlace copiado."); }
  }

  return (
    <article className="card animate-rise overflow-hidden">
      <header className="flex items-center gap-3 px-5 py-4">
        <div className="grid size-11 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft font-bold text-brand ring-2 ring-line">{post.profiles.avatar_url ? <img src={post.profiles.avatar_url} alt="" className="size-full object-cover" /> : post.profiles.username[0]?.toUpperCase()}</div>
        <div className="min-w-0 leading-tight">
          <Link href={`/u/${post.profiles.username}`} className="block truncate text-[15px] font-bold hover:text-brand">@{post.profiles.username}</Link>
          <time className="text-xs text-mute">{new Date(post.created_at).toLocaleDateString("es", { day: "numeric", month: "long" })}</time>
        </div>
      </header>
      {post.media_url && (post.media_type === "video"
        ? <video src={post.media_url} controls playsInline preload="metadata" className="max-h-[520px] w-full bg-black" />
        : <img src={post.media_url} alt="" loading="lazy" className="h-[min(520px,70vh)] w-full object-cover" />)}
      <div className="space-y-3 px-5 pb-4 pt-4">
        {editing ? (
          <div className="space-y-2">
            <textarea className="input" value={text} maxLength={2000} onChange={(e) => setText(e.target.value)} />
            <div className="flex gap-2"><button className="btn" onClick={saveEdit}>Guardar cambios</button><button className="btn-ghost" onClick={() => setEditing(false)}>Cancelar</button></div>
          </div>
        ) : post.content && <p className="whitespace-pre-wrap break-words text-[16px] leading-relaxed">{post.content}</p>}
        <div className="-mx-2 flex items-center gap-1 text-mute">
          <button onClick={toggleLike} aria-label="Me gusta" className={`icon-btn ${liked ? "!text-rose-500" : "hover:!text-rose-500"}`}><Heart size={22} className={liked ? "animate-pop" : ""} fill={liked ? "currentColor" : "none"} />{likes}</button>
          <button onClick={loadComments} aria-label="Comentarios" className="icon-btn"><MessageCircle size={22} />{count}</button>
          <button onClick={share} aria-label="Compartir" className="icon-btn"><Share2 size={21} /></button>
          {mine && <span className="ml-auto flex gap-1">
            <button onClick={() => setEditing(true)} aria-label="Editar" className="icon-btn"><Pencil size={18} /></button>
            <button onClick={remove} aria-label="Eliminar" className="icon-btn hover:!text-red-500"><Trash2 size={18} /></button></span>}
        </div>
        {note && <p role="status" className="text-sm text-mute">{note}</p>}
        {open && (
          <div className="space-y-2 border-t border-line pt-3">
            {comments.length === 0 && <p className="text-sm text-mute">Aún no hay comentarios. Escribe el primero.</p>}
            {comments.map((c) => <p key={c.id} className="text-sm"><b>@{c.profiles.username}</b> {c.content}</p>)}
            <form onSubmit={addComment} className="flex gap-2"><input className="input" maxLength={500} placeholder="Añade un comentario" value={draft} onChange={(e) => setDraft(e.target.value)} /><button className="btn">Enviar</button></form>
          </div>
        )}
      </div>
    </article>
  );
}
