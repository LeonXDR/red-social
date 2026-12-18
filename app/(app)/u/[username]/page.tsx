"use client";
import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import PostCard, { type Post } from "@/components/PostCard";

type Profile = { id: string; username: string; full_name: string | null; bio: string | null; avatar_url: string | null; is_private: boolean };
const SELECT = "id,author_id,content,media_url,media_type,created_at,profiles!author_id(username,avatar_url),likes(user_id),comments(count)";

export default function ProfilePage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = use(params);
  const [me, setMe] = useState<string | null>(null);
  const [p, setP] = useState<Profile | null | undefined>(undefined);
  const [posts, setPosts] = useState<Post[]>([]);
  const [stats, setStats] = useState({ followers: 0, following: 0 });
  const [following, setFollowing] = useState(false); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: u } = await supabase.auth.getUser(); setMe(u.user?.id ?? null);
    const { data: prof } = await supabase.from("profiles").select("id,username,full_name,bio,avatar_url,is_private").eq("username", username.toLowerCase()).maybeSingle();
    setP(prof); if (!prof) return;
    const [a, b, c, d] = await Promise.all([
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", prof.id),
      supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", prof.id),
      supabase.from("follows").select("follower_id").match({ follower_id: u.user!.id, following_id: prof.id }).maybeSingle(),
      supabase.from("posts").select(SELECT).eq("author_id", prof.id).order("created_at", { ascending: false }),
    ]);
    setStats({ followers: a.count ?? 0, following: b.count ?? 0 }); setFollowing(!!c.data); setPosts((d.data as unknown as Post[]) ?? []);
  }, [username]);
  useEffect(() => { load(); }, [load]);

  async function toggleFollow() {
    if (!p || !me) return; setBusy(true);
    if (following) await supabase.from("follows").delete().match({ follower_id: me, following_id: p.id });
    else await supabase.from("follows").insert({ follower_id: me, following_id: p.id });
    await load(); setBusy(false);
  }

  if (p === undefined || !me) return <p className="p-8 text-center text-mute">Cargando…</p>;
  if (p === null) return <p className="p-8 text-center text-mute">No existe el usuario @{username}.</p>;
  const own = p.id === me; const hidden = p.is_private && !own && !following;
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <section className="flex items-center gap-4 rounded-2xl border border-line bg-surface p-5">
        <div className="size-20 shrink-0 overflow-hidden rounded-full bg-line">{p.avatar_url && <img src={p.avatar_url} alt="" className="size-full object-cover" />}</div>
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="text-xl font-bold">@{p.username}{p.is_private && <span className="ml-2 text-xs font-normal text-mute">Privado</span>}</h1>
          {p.full_name && <p className="font-medium">{p.full_name}</p>}
          {p.bio && <p className="text-sm text-mute">{p.bio}</p>}
          <p className="text-sm text-mute">{posts.length} publicaciones · {stats.followers} seguidores · {stats.following} siguiendo</p>
        </div>
        {own ? <Link href="/settings" className="btn-ghost">Editar perfil</Link>
          : <button className={following ? "btn-ghost" : "btn"} disabled={busy} onClick={toggleFollow}>{following ? "Dejar de seguir" : "Seguir"}</button>}
      </section>
      {hidden && <p className="py-8 text-center text-mute">Esta cuenta es privada. Síguela para ver sus publicaciones.</p>}
      {!hidden && posts.length === 0 && <p className="py-8 text-center text-mute">Sin publicaciones todavía.</p>}
      {!hidden && posts.map((x) => <PostCard key={x.id} post={x} me={me} onChange={load} />)}
    </div>
  );
}
