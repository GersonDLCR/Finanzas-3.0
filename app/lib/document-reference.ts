import {validDate} from "./catalog.ts";
import type {Entry} from "./ledger.ts";
export type Fingerprint={sha256:string;size:number;mime:"application/pdf"|"image/png"|"image/jpeg"};
export type DocumentSnapshot={name:string;date:string;kind:"receipt"|"contract"|"statement"|"other";reference:string;entry:string;note:string;archived:boolean;fingerprint?:Fingerprint;recordedAt?:string;reason?:string};
export type DocumentRef=DocumentSnapshot&{id:string;history?:DocumentSnapshot[]};
const checkText=(v:unknown,max:number,required=true)=>{if(typeof v!=="string"||v.length>max||required&&!v.trim()||/[\x00-\x1f\x7f]/.test(v))throw Error("Texto documental inválido.");return v.trim();};
const mimeTypes=["application/pdf","image/png","image/jpeg"] as const;
const maxBytes=5*1024*1024;
export function validateFingerprint(f:Fingerprint):Fingerprint{if(!f||typeof f.sha256!=="string"||!/^[a-f0-9]{64}$/.test(f.sha256)||!Number.isInteger(f.size)||f.size<8||f.size>maxBytes||!mimeTypes.includes(f.mime))throw Error("Huella documental inválida.");return {sha256:f.sha256,size:f.size,mime:f.mime};}
export async function fingerprintFile(file:Blob):Promise<Fingerprint>{
 if(file.size<8||file.size>maxBytes)throw Error("Selecciona un PDF, PNG o JPEG de hasta 5 MiB.");
 const bytes=new Uint8Array(await file.arrayBuffer());
 const starts=(sig:number[])=>sig.every((n,i)=>bytes[i]===n);
 const mime=starts([37,80,68,70,45])?"application/pdf":starts([137,80,78,71,13,10,26,10])?"image/png":starts([255,216,255])?"image/jpeg":null;
 if(!mime)throw Error("Firma de archivo no admitida. No se aceptan ZIP, XML ni archivos activos.");
 const hash=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
 return validateFingerprint({sha256:Array.from(hash,b=>b.toString(16).padStart(2,"0")).join(""),size:file.size,mime});
}
function snapshot(v:DocumentSnapshot):DocumentSnapshot{
 if(!v||!validDate(v.date)||!["receipt","contract","statement","other"].includes(v.kind)||typeof v.archived!=="boolean"||typeof v.entry!=="string"||v.entry&&!/^[a-z]+-[a-z0-9-]{1,90}$/.test(v.entry))throw Error("Referencia documental inválida.");
 if(v.recordedAt!==undefined&&(typeof v.recordedAt!=="string"||!Number.isFinite(Date.parse(v.recordedAt))||new Date(v.recordedAt).toISOString()!==v.recordedAt))throw Error("Fecha de edición inválida.");
 if((v.recordedAt===undefined)!==(v.reason===undefined))throw Error("Edición documental sin trazabilidad.");
 return {name:checkText(v.name,80),date:v.date,kind:v.kind,reference:checkText(v.reference,100),entry:v.entry,note:checkText(v.note,160,false),archived:v.archived,...(v.fingerprint!==undefined?{fingerprint:validateFingerprint(v.fingerprint)}:{}),...(v.recordedAt!==undefined?{recordedAt:v.recordedAt,reason:checkText(v.reason,100)}:{})};
}
export function canonicalDocument(v:DocumentRef):DocumentRef{
 if(!v||typeof v.id!=="string"||!/^document-[a-z0-9-]{1,90}$/.test(v.id))throw Error("Documento inválido.");
 const current=snapshot(v),history=v.history;
 if(history!==undefined&&(!Array.isArray(history)||history.length>30||history.length<1||!current.recordedAt))throw Error("Historial documental inválido.");
 const past=history?.map(snapshot);
 if(past&&past.some((x,i)=>i>0&&(!x.recordedAt||!!past[i-1].recordedAt&&x.recordedAt<past[i-1].recordedAt!)||!!x.recordedAt&&x.recordedAt>current.recordedAt!))throw Error("Historial documental fuera de orden.");
 return {id:v.id,...current,...(past?{history:past}:{})};
}
export function reviseDocument(old:DocumentRef|undefined,input:DocumentRef,expectedVersion:number,reason:string,now:string,entries:Entry[]){
 if((old?1+(old.history?.length??0):0)!==expectedVersion)throw Error("La referencia cambió. Vuelve a abrir el formulario.");
 if(input.entry&&!entries.some(e=>e.id===input.entry))throw Error("Asiento vinculado no encontrado.");
 const next:DocumentRef={...input,...(old?.fingerprint&&!input.fingerprint?{fingerprint:old.fingerprint}:{}),recordedAt:now,reason:old?checkText(reason,100):"Alta inicial",...(old?{history:[...(old.history??[]),snapshot(old)]}:{})};
 return canonicalDocument(next);
}
