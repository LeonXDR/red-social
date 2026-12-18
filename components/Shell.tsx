"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, User, Settings, LogOut, Moon, Sun } from "lucide-react";
import { supabase } from "@/lib/supabase";
import RightPanel from "@/components/RightPanel";

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname(); const router = useRouter();
  const [username, setUsername] = useState<string | null>(null);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    setDark(document.documentElement.classList.contains("dark"));
    supabase.auth.getUser().then(async ({ data }) => {
      if (!data.user) return;
      const { data: p } = await supabase.from("profiles").select("username").eq("id", data.user.id).single();
      setUsername(p?.username ?? null);
    });
  }, []);

  function toggleTheme() {
    const next = !dark; setDark(next);
    document.documentElement.classList.toggle("dark", next);
    localStorage.theme = next ? "dark" : "light";
  }
  async function logout() { await supabase.auth.signOut(); router.replace("/login"); router.refresh(); }

  const items = [
    { href: "/", label: "Inicio", Icon: Home },
    { href: username ? `/u/${username}` : "/", label: "Perfil", Icon: User },
    { href: "/settings", label: "Ajustes", Icon: Settings },
  ];
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl">
      <aside className="sticky top-0 hidden h-screen w-56 shrink-0 flex-col gap-1 border-r border-line p-4 md:flex">
        <span className="mb-6 px-3 text-3xl font-extrabold tracking-tight text-brand">SOCIALIX</span>
        {items.map(({ href, label, Icon }) => (
          <Link key={label} href={href} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition hover:bg-surface ${active(href) ? "bg-surface text-brand shadow-sm" : ""}`}><Icon size={20} />{label}</Link>
        ))}
        <div className="mt-auto space-y-1">
          <button onClick={toggleTheme} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-mute hover:bg-surface">{dark ? <Sun size={20} /> : <Moon size={20} />}{dark ? "Modo claro" : "Modo oscuro"}</button>
          <button onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-mute hover:bg-surface"><LogOut size={20} />Cerrar sesión</button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 px-3 pb-24 pt-5 md:px-6 md:pb-8">{children}</main>
      <aside className="sticky top-0 hidden h-screen w-80 shrink-0 overflow-y-auto p-4 lg:block"><RightPanel /></aside>
      <nav className="fixed inset-x-0 bottom-0 z-10 flex justify-around border-t border-line bg-glass p-2 backdrop-blur md:hidden">
        {items.map(({ href, label, Icon }) => (
          <Link key={label} href={href} aria-label={label} className={`rounded-xl p-2 ${active(href) ? "text-brand" : "text-mute"}`}><Icon size={24} /></Link>
        ))}
        <button onClick={toggleTheme} aria-label="Cambiar tema" className="rounded-xl p-2 text-mute">{dark ? <Sun size={24} /> : <Moon size={24} />}</button>
        <button onClick={logout} aria-label="Cerrar sesión" className="rounded-xl p-2 text-mute"><LogOut size={24} /></button>
      </nav>
    </div>
  );
}
