import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { availableProviders } from "../lib/auth-server";
import { ProviderButton } from "../components/auth-actions";
import Icon from "../components/ui-icon";
async function AccessOptions(){
 await connection();
 const providers=availableProviders();
 return <><div className="auth-status"><Icon name="shield"/>{providers.length?"Acceso gestionado por proveedores oficiales":"Acceso real pendiente de configuración"}</div><div className="auth-providers"><ProviderButton provider="google" enabled={providers.includes("google")}/><ProviderButton provider="apple" enabled={providers.includes("apple")}/></div><p className="auth-note">{providers.length?"El acceso inicial permite consultar únicamente tu perfil. La información financiera autenticada aún no está habilitada.":"No necesitas ingresar contraseñas aquí. Los botones se activarán cuando se configuren las credenciales oficiales."}</p>{providers.length>0&&<Link className="auth-secondary" href="/mi-perfil">Consultar mi sesión</Link>}</>;
}
export default function LoginPage(){
 return <main className="auth-layout"><section className="auth-visual"><Link href="/" className="auth-brand"><span className="auth-mark">G<span>•</span></span><span>gliwy<small>FINANZAS</small></span></Link><div className="auth-visual-content"><span className="auth-overline">FINANZAS GLIWY</span><h1>Tu dinero, en orden.</h1><p>Un espacio para tus finanzas personales, tu familia, tus proyectos y tu negocio.</p><div className="auth-benefits"><span><Icon name="wallet"/> Espacios financieros independientes</span><span><Icon name="chart"/> Control de ingresos y gastos</span><span><Icon name="shield"/> Acceso con proveedores oficiales</span></div></div><span className="auth-visual-footer">Gestión financiera · Perú</span></section><section className="auth-main"><div className="auth-card"><Link className="auth-back" href="/">← Volver al panel de demostración</Link><div className="auth-card-heading"><h2>Bienvenido a Gliwy</h2><p>Elige cómo acceder a tu perfil financiero.</p></div><Suspense fallback={<p className="auth-note">Comprobando proveedores disponibles…</p>}><AccessOptions/></Suspense><div className="auth-divider"><span/>o explora sin una cuenta<span/></div><Link className="auth-primary" href="/">Continuar con datos de prueba</Link><p className="auth-note">La demostración almacena datos ficticios en este navegador. No uses información financiera real.</p></div><footer className="auth-footer">GR – Finanzas Gliwy</footer></section></main>;
}
