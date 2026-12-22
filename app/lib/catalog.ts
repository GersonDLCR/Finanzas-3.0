import {currencies,validRate,toPen,type Currency} from "./currency.ts";
// E03-B: stable identifiers, local multi-currency asset accounts and one-level categories.
export const accountTypes=["cash","bank","wallet","savings","other"] as const;
export type AccountType=typeof accountTypes[number];
export const accountTypeLabels:Record<AccountType,string>={cash:"Efectivo",bank:"Cuenta bancaria",wallet:"Billetera digital",savings:"Ahorros",other:"Otra cuenta"};
export const categoryTypes=["both","income","expense"] as const;
export type CategoryType=typeof categoryTypes[number];
export const categoryTypeLabels:Record<CategoryType,string>={both:"Ingreso y gasto",income:"Ingreso",expense:"Gasto"};
export const accountNames=["Efectivo","Cuenta bancaria","Billetera digital"] as const;
export const categoryNames=["Trabajo","Hogar","Transporte","Alimentación","Salud","Educación","Otros"] as const;
export type Account={id:string;name:string;type:AccountType;opening:number;openingDate:string;archived:boolean;currency?:Currency;openingRate?:number};
export type Category={id:string;name:string;type:CategoryType;parentId:string|null;archived:boolean};
export type Catalog={accounts:Account[];categories:Category[]};
const UUID="[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
const accountId=new RegExp("^acct-"+UUID+"$"),categoryId=new RegExp("^cat-"+UUID+"$");
export const minDate="2026-11-01";
export const defaultCatalog:Catalog={
 accounts:accountNames.map((name,i)=>({id:name,name,type:(["cash","bank","wallet"] as const)[i],opening:0,openingDate:minDate,archived:false})),
 categories:categoryNames.map(name=>({id:name,name,type:"both",parentId:null,archived:false})),
};
export const seedOpening:Record<string,number>={"Efectivo":45000,"Cuenta bancaria":180000,"Billetera digital":12000};
export function parseCents(value:string):number{
 const clean=value.trim().replace(",",".");
 if(!/^\d{1,8}(?:\.\d{1,2})?$/.test(clean))throw new Error("Escribe un importe positivo con hasta dos decimales.");
 const [integer,decimal=""]=clean.split(".");
 const cents=Number(integer)*100+Number(decimal.padEnd(2,"0"));
 if(!Number.isSafeInteger(cents)||cents<=0)throw new Error("El importe debe ser mayor a cero.");
 return cents;
}
export function parseOpening(value:string):number{
 if(/^0+(?:[.,]0{1,2})?$/.test(value.trim()))return 0;
 return parseCents(value);
}
export function validDate(value:string){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<minDate||value>"2099-12-31")return false;
 const date=new Date(value+"T00:00:00Z");
 return !Number.isNaN(date.valueOf())&&date.toISOString().slice(0,10)===value;
}
function cleanName(value:string){
 if(typeof value!=="string")throw new Error("Nombre inválido.");
 const name=value.trim().replace(/\s+/g," ");
 if(name.length<2||name.length>48||/[\u0000-\u001f\u007f]/.test(name))throw new Error("Escribe un nombre de 2 a 48 caracteres.");
 return name;
}
function uniqueName(name:string,id:string,existing:readonly {id:string;name:string}[]){
 if(existing.some(e=>e.id!==id&&e.name.toLocaleLowerCase("es")===name.toLocaleLowerCase("es")))throw new Error("Ya existe un registro con ese nombre.");
}
export function currencyOf(account:Account):Currency{return account.currency??"PEN";}
export function validateAccount(input:Account,existing:readonly Account[]):Account{
 const name=cleanName(input.name);
 if(typeof input.id!=="string"||(!accountNames.includes(input.id as typeof accountNames[number])&&!accountId.test(input.id))||!accountTypes.includes(input.type)||typeof input.archived!=="boolean")throw new Error("Cuenta inválida.");
 if(!Number.isSafeInteger(input.opening)||input.opening<0||input.opening>9999999999||!validDate(input.openingDate))throw new Error("Saldo o fecha de apertura inválidos.");
 const currency=currencyOf(input);
 if(!currencies.includes(currency))throw new Error("Moneda no admitida.");
 if(currency!=="PEN"&&input.opening>0){if(!validRate(input.openingRate))throw new Error("Indica el tipo de cambio de apertura.");toPen(input.opening,input.openingRate);}
 if(accountNames.includes(input.id as typeof accountNames[number])&&(input.opening!==0||input.openingDate!==minDate||currency!=="PEN"))throw new Error("La apertura de las cuentas iniciales no puede cambiarse.");
 uniqueName(name,input.id,existing);
 return {id:input.id,name,type:input.type,opening:input.opening,openingDate:input.openingDate,archived:input.archived,...(currency!=="PEN"?{currency,...(input.opening>0?{openingRate:input.openingRate}:{})}:{})};
}
export function validateCategory(input:Category,existing:readonly Category[]):Category{
 const name=cleanName(input.name);
 if(typeof input.id!=="string"||(!categoryNames.includes(input.id as typeof categoryNames[number])&&!categoryId.test(input.id))||!categoryTypes.includes(input.type)||typeof input.archived!=="boolean")throw new Error("Categoría inválida.");
 if(input.parentId!==null){
  const parent=existing.find(c=>c.id===input.parentId);
  if(!parent||parent.id===input.id||parent.parentId!==null||(parent.type!=="both"&&parent.type!==input.type))throw new Error("Selecciona una categoría principal compatible; no se admiten más niveles.");
  if(parent.archived&&!input.archived)throw new Error("La categoría principal está archivada.");
 }
 if(input.archived&&existing.some(c=>c.parentId===input.id&&!c.archived))throw new Error("Archiva primero las subcategorías activas.");
 uniqueName(name,input.id,existing);
 return {id:input.id,name,type:input.type,parentId:input.parentId,archived:input.archived};
}
export function decodeCatalog(raw:string|null):Catalog{
 if(raw===null)return defaultCatalog;
 const parsed=JSON.parse(raw) as Partial<Catalog>;
 if(!parsed||!Array.isArray(parsed.accounts)||!Array.isArray(parsed.categories)||parsed.accounts.length>60||parsed.categories.length>100)throw new Error("Catálogo no válido.");
 const unique=(rows:readonly {id:string}[])=>new Set(rows.map(r=>r.id)).size===rows.length;
 if(!unique(parsed.accounts)||!unique(parsed.categories))throw new Error("Identificadores duplicados.");
 const accounts=parsed.accounts.map(a=>validateAccount(a,parsed.accounts!));
 const categories=parsed.categories.map(c=>validateCategory(c,parsed.categories!));
 if(defaultCatalog.accounts.some(a=>!accounts.some(x=>x.id===a.id))||defaultCatalog.categories.some(a=>!categories.some(x=>x.id===a.id&&x.parentId===null&&x.type==="both")))throw new Error("Faltan cuentas o categorías iniciales.");
 return {accounts,categories};
}
export function accountLabel(catalog:Catalog,id:string){return catalog.accounts.find(a=>a.id===id)?.name??id;}
export function categoryLabel(catalog:Catalog,id:string){
 const c=catalog.categories.find(x=>x.id===id);
 return c?(c.parentId?(catalog.categories.find(x=>x.id===c.parentId)?.name??"")+" / ":"")+c.name:id;
}
export function postingLabel(catalog:Catalog,code:string){
 const [prefix,...parts]=code.split(":"),id=parts.join(":");
 return prefix==="Activo"?prefix+" · "+accountLabel(catalog,id):prefix==="Ingreso"||prefix==="Gasto"?prefix+" · "+categoryLabel(catalog,id):code.replace(":"," · ");
}
export function selectableCategories(catalog:Catalog,type:"income"|"expense"|"transfer"){
 return catalog.categories.filter(c=>!c.archived&&(c.type==="both"||c.type===type));
}
export function replaceAccount(catalog:Catalog,input:Account):Catalog{
 const old=catalog.accounts.find(a=>a.id===input.id);
 if(!old&&catalog.accounts.length>=60)throw new Error("Máximo 60 cuentas por espacio.");
 if(old&&(old.opening!==input.opening||old.openingDate!==input.openingDate||currencyOf(old)!==currencyOf(input)||old.openingRate!==input.openingRate))throw new Error("No se puede modificar una apertura registrada.");
 const a=validateAccount(input,catalog.accounts);
 return {...catalog,accounts:old?catalog.accounts.map(x=>x.id===a.id?a:x):[...catalog.accounts,a]};
}
export function replaceCategory(catalog:Catalog,input:Category):Catalog{
 const old=catalog.categories.find(c=>c.id===input.id);
 if(!old&&catalog.categories.length>=100)throw new Error("Máximo 100 categorías por espacio.");
 if(old&&(old.parentId!==input.parentId||old.type!==input.type))throw new Error("No se puede cambiar el tipo o la jerarquía de una categoría registrada.");
 const c=validateCategory(input,catalog.categories);
 return {...catalog,categories:old?catalog.categories.map(x=>x.id===c.id?c:x):[...catalog.categories,c]};
}
