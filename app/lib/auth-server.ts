import "server-only";
import type { NextAuthOptions } from "next-auth";
import Google from "next-auth/providers/google";
import Apple from "next-auth/providers/apple";
import { readAuthSettings,safeAuthRedirect,verifiedProfile } from "./auth-settings";
export function authOptions():NextAuthOptions|null{
 const settings=readAuthSettings(process.env);
 if(!settings)return null;
 const appleEnabled=settings.providers.some(p=>p.id==="apple");
 const transientCookie=(name:string)=>({name:"__Secure-next-auth."+name,options:{httpOnly:true,sameSite:"none" as const,path:"/",secure:true,maxAge:900}});
 return {
  secret:settings.secret,
  providers:settings.providers.map(p=>p.id==="google"?Google({clientId:p.clientId,clientSecret:p.clientSecret,checks:["pkce","state","nonce"]}):Apple({clientId:p.clientId,clientSecret:p.clientSecret,checks:["pkce","state","nonce"]})),
  session:{strategy:"jwt",maxAge:60*60},
  jwt:{maxAge:60*60},
  useSecureCookies:settings.origin.startsWith("https://"),
  // Apple POSTs the response across sites. Only short-lived OAuth check cookies
  // opt into SameSite=None; the session and CSRF cookies retain library defaults.
  ...(appleEnabled?{cookies:{pkceCodeVerifier:transientCookie("pkce.code_verifier"),state:transientCookie("state"),nonce:transientCookie("nonce")}}:{}),
  pages:{signIn:"/acceso",error:"/acceso"},
  debug:false,
  logger:{error(code){console.error("Authentication error:",code);},warn(code){console.warn("Authentication warning:",code);},debug(){}},
  callbacks:{
   signIn({account,profile}){return !!account&&typeof account.providerAccountId==="string"&&verifiedProfile(account.provider,profile);},
   redirect({url}){return safeAuthRedirect(url,settings.origin);},
   jwt({token}){delete token.picture;return token;},
   session({session}){return {expires:session.expires,user:{name:session.user?.name??null,email:session.user?.email??null}};},
  },
 };
}
export function availableProviders(){return readAuthSettings(process.env)?.providers.map(p=>p.id)??[];}
