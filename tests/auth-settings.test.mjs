import test from "node:test";
import assert from "node:assert/strict";
import {readAuthSettings,safeAuthRedirect,verifiedProfile} from "../app/lib/auth-settings.ts";
const base={GLIWY_AUTH_ENABLED:"true",NEXTAUTH_URL:"https://finanzas-gliwy-3.vercel.app",NEXTAUTH_SECRET:"test-0123456789-abcdefghijklmnopqrstuvwxyz",GOOGLE_CLIENT_ID:"synthetic-id",GOOGLE_CLIENT_SECRET:"synthetic-secret"};
test("auth remains closed without opt-in, secure origin, session secret and provider",()=>{
 for(const patch of [{GLIWY_AUTH_ENABLED:"false"},{NEXTAUTH_SECRET:"short"},{NEXTAUTH_SECRET:"x".repeat(48)},{NEXTAUTH_URL:"http://example.com"},{NEXTAUTH_URL:"https://example.com/a"},{GOOGLE_CLIENT_SECRET:""}])assert.equal(readAuthSettings({...base,...patch}),null);
 assert.deepEqual(readAuthSettings(base).providers.map(p=>p.id),["google"]);
 assert.equal(readAuthSettings({...base,NEXTAUTH_URL:"http://localhost:3000"}).origin,"http://localhost:3000");
});
test("Apple requires https and signed credential shape",()=>{
 const apple={...base,APPLE_CLIENT_ID:"synthetic-apple",APPLE_CLIENT_SECRET:"aaa.bbb.ccc"};
 assert.deepEqual(readAuthSettings(apple).providers.map(p=>p.id),["google","apple"]);
 assert.deepEqual(readAuthSettings({...apple,NEXTAUTH_URL:"http://localhost:3000"}).providers.map(p=>p.id),["google"]);
});
test("redirects remain on approved access and profile paths",()=>{
 const origin=base.NEXTAUTH_URL;
 for(const url of ["https://evil.example/mi-perfil","//evil.example","javascript:alert(1)","/api/auth/session","/","https://user:pass@finanzas-gliwy-3.vercel.app/acceso"])assert.equal(safeAuthRedirect(url,origin),origin+"/mi-perfil");
 assert.equal(safeAuthRedirect("/acceso?evil=1",origin),origin+"/acceso");
});
test("only verified provider profiles and subject can establish session",()=>{
 const verified={sub:"test-subject",email:"test@example.invalid",email_verified:true};
 assert.equal(verifiedProfile("google",verified),true);
 assert.equal(verifiedProfile("apple",{...verified,email_verified:"true"}),true);
 assert.equal(verifiedProfile("google",{...verified,email_verified:false}),false);
 assert.equal(verifiedProfile("google",{...verified,sub:""}),false);
 assert.equal(verifiedProfile("other",verified),false);
});
