import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Finanzas Gliwy | Gestión financiera",
  description: "Plataforma de gestión financiera personal y familiar. Demostración inicial.",
  robots: { index: false, follow: false },
};
export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="es-PE"><body>{children}</body></html>;
}
