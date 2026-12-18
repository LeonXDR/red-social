import type { Metadata } from "next";
import { Bricolage_Grotesque } from "next/font/google";
import "./globals.css";
const font = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font" });
export const metadata: Metadata = { title: "SOCIALIX", description: "Comparte, conecta, descubre." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning className={font.variable}>
      <head><script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.theme;if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch(e){}` }} /></head>
      <body>{children}</body>
    </html>
  );
}
