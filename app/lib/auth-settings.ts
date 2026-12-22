// Public-ready status is derived on the server, never from browser configuration.
// This function takes environment values explicitly for deterministic tests.
export type AuthProviderId="google"|"apple";
type Environment=Readonly<Record<string,string|undefined>>;
type ProviderCredentials={id:AuthProviderId;clientId:string;clientSecret:string};
export type AuthSettings={origin:string;secret:string;providers:ProviderCredentials[]};
export function readAuthSettings(env:Environment):AuthSettings|null{
 if(env.GLIWY_AUTH_ENABLED!=="true")return null;
 const secret=env.NEXTAUTH_SECRET?.trim()??"";
 if(secret.length<32||new Set(secret).size<12)return null;
 let url:URL;
 try{url=new URL(env.NEXTAUTH_URL??"");}catch{return null;}
 const local=url.hostname==="localhost"||url.hostname==="127.0.0.1";
 if((url.protocol!=="https:"&&!(url.protocol==="http:"&&local))||url.username||url.password||url.pathname!=="/"||url.search||url.hash)return null;
 const providers:ProviderCredentials[]=[];
 const add=(id:AuthProviderId,clientId:string|undefined,clientSecret:string|undefined)=>{
  if(clientId?.trim()&&clientSecret?.trim())providers.push({id,clientId:clientId.trim(),clientSecret:clientSecret.trim()});
 };
 add("google",env.GOOGLE_CLIENT_ID,env.GOOGLE_CLIENT_SECRET);
 // Apple callbacks use form_post and Secure transient cookies; require HTTPS.
 if(url.protocol==="https:"&&env.APPLE_CLIENT_SECRET?.split(".").length===3)add("apple",env.APPLE_CLIENT_ID,env.APPLE_CLIENT_SECRET);
 if(!providers.length)return null;
 return {origin:url.origin,secret,providers};
}
export function safeAuthRedirect(value:string,origin:string):string{
 try{
  const url=new URL(value,origin);
  if(url.origin===origin&&["/acceso","/mi-perfil"].includes(url.pathname)&&!url.username&&!url.password)return origin+url.pathname;
 }catch{/* fall through */}
 return origin+"/mi-perfil";
}
export function verifiedProfile(provider:string,profile:unknown):boolean{
 if(!profile||typeof profile!=="object"||!["google","apple"].includes(provider))return false;
 const p=profile as Record<string,unknown>;
 return typeof p.sub==="string"&&p.sub.length>0&&typeof p.email==="string"&&p.email.length>0&&(p.email_verified===true||(provider==="apple"&&p.email_verified==="true"));
}
