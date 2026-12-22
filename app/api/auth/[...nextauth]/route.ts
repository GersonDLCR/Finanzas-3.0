import NextAuth from "next-auth";
import { type NextRequest } from "next/server";
import { authOptions } from "../../../lib/auth-server";
import { readAuthSettings } from "../../../lib/auth-settings";

async function handler(request:NextRequest,context:{params:Promise<{nextauth:string[]}>}){
 const config=authOptions(),settings=readAuthSettings(process.env);
 if(!config||!settings)return Response.json({error:"Autenticación aún no configurada."},{status:503,headers:{"Cache-Control":"no-store"}});
 // Restrict requests to the explicitly registered origin; no authentication on
 // arbitrary preview domains using production OAuth credentials.
 if(request.headers.get("host")?.toLowerCase()!==new URL(settings.origin).host.toLowerCase())return Response.json({error:"Origen de autenticación no autorizado."},{status:403,headers:{"Cache-Control":"no-store"}});
 const response:Response=await NextAuth(config)(request,context);
 response.headers.set("Cache-Control","no-store");
 return response;
}
export {handler as GET,handler as POST};
