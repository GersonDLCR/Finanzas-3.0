import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "../lib/auth-server";
import { SignOutButton } from "../components/auth-actions";
async function ProtectedProfile(){
 await connection();
 const options=authOptions();
 if(!options)redirect("/acceso");
 const session=await getServerSession(options);
 if(!session?.user?.email)redirect("/acceso");
 return <div className="auth-card profile-card"><span className="profile-mark">G<span>•</span></span><h1>Mi perfil</h1><p>Sesión autenticada mediante un proveedor oficial.</p><div className="profile-fields"><div><small>Nombre</small><strong>{session.user.name||"Sin nombre registrado"}</strong></div><div><small>Correo verificado</small><strong>{session.user.email}</strong></div></div><p className="auth-note">Tu sesión no concede todavía acceso a datos financieros. La persistencia y las membresías seguras se habilitarán en una etapa posterior.</p><SignOutButton/><Link className="auth-secondary" href="/">Abrir la demostración independiente</Link></div>;
}
export default function ProfilePage(){return <main className="profile-layout"><Suspense fallback={<p>Verificando sesión…</p>}><ProtectedProfile/></Suspense></main>;}
