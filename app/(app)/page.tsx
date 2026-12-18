"use client";
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import Composer from "@/components/Composer";
import PostCard, { type Post } from "@/components/PostCard";

export const SELECT = "id,author_id,content,media_url,media_type,created_at,profiles!author_id(username,avatar_url),likes(user_id),comments(count)";

export default function Feed() {
  const [me, setMe] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [error, setError] = useState<string | false>(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase.from("posts").select(SELECT).order("created_at", { ascending: false }).limit(40);
    if (error) { console.error("feed:", error); setError(error.message); setPosts([]); } else { setError(false); setPosts(data as unknown as Post[]); }
  }, []);

  useEffect(() => { supabase.auth.getUser().then(({ data }) => setMe(data.user?.id ?? null)); load(); }, [load]);

  if (!me || posts === null) return (
    <div className="mx-auto max-w-xl space-y-4" aria-busy="true">
      <div className="skeleton h-36" />
      {[0, 1].map((i) => <div key={i} className="card space-y-4 p-5"><div className="flex items-center gap-3"><div className="skeleton size-11 !rounded-full" /><div className="skeleton h-4 w-32" /></div><div className="skeleton h-64" /><div className="skeleton h-4 w-2/3" /></div>)}
    </div>
  );
  return (
    <div className="mx-auto max-w-xl space-y-5">
      <Composer userId={me} onPosted={load} />
      {error && <p className="text-center text-red-500">No se pudo cargar el feed: {error} <button className="underline" onClick={load}>Reintentar</button></p>}
      {!error && posts.length === 0 && <p className="py-10 text-center text-mute">Todavía no hay publicaciones. Publica la primera.</p>}
      {posts.map((p) => <PostCard key={p.id} post={p} me={me} onChange={load} />)}
    </div>
  );
}
