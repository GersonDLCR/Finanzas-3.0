"use client";
import { useState } from "react";
import { signIn,signOut } from "next-auth/react";
import type { AuthProviderId } from "../lib/auth-settings";
export function ProviderButton({provider,enabled}:{provider:AuthProviderId;enabled:boolean}){
 const [working,setWorking]=useState(false),[error,setError]=useState(false);
 const name=provider==="google"?"Google":"Apple";
 async function start(){
  if(!enabled||working)return;
  setWorking(true);setError(false);
  try{await signIn(provider,{callbackUrl:"/mi-perfil"});}
  catch{setError(true);setWorking(false);}
 }
 return <><button className="auth-provider" disabled={!enabled||working} onClick={start}><span className="auth-provider-icon">{provider==="google"?"G":"A"}</span><span><strong>{working?"Conectando…":"Continuar con "+name}</strong><small>{enabled?"Proveedor oficial":"Pendiente de configuración"}</small></span><span aria-hidden="true">→</span></button>{error&&<p role="alert" className="auth-error">No se pudo iniciar el acceso. Inténtalo nuevamente.</p>}</>;
}
export function SignOutButton(){
 const [working,setWorking]=useState(false),[error,setError]=useState(false);
 return <><button className="auth-primary" disabled={working} onClick={async()=>{setWorking(true);setError(false);try{await signOut({callbackUrl:"/acceso"});}catch{setError(true);setWorking(false);}}}>{working?"Cerrando…":"Cerrar sesión"}</button>{error&&<p role="alert" className="auth-error">No se pudo cerrar la sesión. Intenta otra vez.</p>}</>;
}
