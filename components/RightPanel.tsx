"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Hash, UserPlus, Check } from "lucide-react";
import { supabase } from "@/lib/supabase";

type Suggest = { id: string; username: string; avatar_url: string | null };

export default function RightPanel() {
  const [tags, setTags] = useState<[string, number][] | null>(null);
  const [people, setPeople] = useState<Suggest[] | null>(null);
  const [followed, setFollowed] = useState<Set<string>>(new Set());
  const [me, setMe] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data: u } = await supabase.auth.getUser();
      const uid = u.user?.id ?? null; setMe(uid);
      const { data: posts } = await supabase.from("posts").select("hashtags").order("created_at", { ascending: false }).limit(200);
      const count = new Map<string, number>();
      (posts ?? []).forEach((p: { hashtags: string[] }) => p.hashtags?.forEach((h) => count.set(h, (count.get(h) ?? 0) + 1)));
      setTags([...count.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6));
      if (!uid) return setPeople([]);
      const { data: f } = await supabase.from("follows").select("following_id").eq("follower_id", uid);
      const skip = [uid, ...(f ?? []).map((x: { following_id: string }) => x.following_id)];
      const { data: prof } = await supabase.from("profiles").select("id,username,avatar_url").not("id", "in", `(${skip.join(",")})`).eq("status", "active").limit(5);
      setPeople((prof as Suggest[]) ?? []);
    })();
  }, []);

  async function follow(id: string) {
    if (!me) return;
    setFollowed((s) => new Set(s).add(id));
    const { error } = await supabase.from("follows").insert({ follower_id: me, following_id: id });
    if (error) setFollowed((s) => { const n = new Set(s); n.delete(id); return n; });
  }

  return (
    <div className="space-y-4">
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">Tendencias</h2>
        {tags === null ? <div className="skeleton h-24" /> : tags.length === 0 ? <p className="text-sm text-mute">Aún no hay hashtags. Usa #algo en tus publicaciones.</p> : (
          <ul className="space-y-1">
            {tags.map(([t, n]) => (
              <li key={t} className="flex items-center gap-3 rounded-xl px-2 py-2">
                <span className="grid size-9 place-items-center rounded-full bg-brand-soft text-brand"><Hash size={16} /></span>
                <div className="leading-tight"><p className="font-semibold">#{t}</p><p className="text-xs text-mute">{n} {n === 1 ? "publicación" : "publicaciones"}</p></div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-bold">A quién seguir</h2>
        {people === null ? <div className="skeleton h-24" /> : people.length === 0 ? <p className="text-sm text-mute">No hay más personas por ahora.</p> : (
          <ul className="space-y-1">
            {people.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-1.5">
                <div className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full bg-brand-soft font-bold text-brand">{p.avatar_url ? <img src={p.avatar_url} alt="" className="size-full object-cover" /> : p.username[0]?.toUpperCase()}</div>
                <Link href={`/u/${p.username}`} className="min-w-0 flex-1 truncate font-semibold hover:text-brand">@{p.username}</Link>
                <button className="btn-ghost !px-2.5 !py-1.5" onClick={() => follow(p.id)} disabled={followed.has(p.id)} aria-label={`Seguir a ${p.username}`}>
                  {followed.has(p.id) ? <><Check size={16} />Siguiendo</> : <><UserPlus size={16} />Seguir</>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
