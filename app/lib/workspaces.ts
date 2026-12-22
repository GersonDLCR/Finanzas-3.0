// E02-C: local workspace model and reference permission policy.
// Real authentication and membership authorization must be server-enforced.
export const spaceTypes=["personal","family","business","work"] as const;
export type SpaceType=typeof spaceTypes[number];
export const spaceTypeLabels:Record<SpaceType,string>={personal:"Personal",family:"Familiar",business:"Empresarial",work:"Laboral"};
export type Workspace={id:string;name:string;type:SpaceType};
export const defaultSpaces:Workspace[]=[
 {id:"personal",name:"Mi espacio personal",type:"personal"},
 {id:"family",name:"Mi hogar",type:"family"},
 {id:"business",name:"Mi negocio",type:"business"},
];
export const roles=["owner","admin","operator","reader"] as const;
export type Role=typeof roles[number];
export const roleLabels:Record<Role,string>={owner:"Propietario",admin:"Administrador",operator:"Operador",reader:"Consulta"};
export const capabilities=["view","post","reverse","export","rename","create","manageMembers"] as const;
export type Capability=typeof capabilities[number];
const rolePermissions:Record<Role,readonly Capability[]>={
 owner:capabilities,
 admin:["view","post","reverse","export","rename"],
 operator:["view","post"],
 reader:["view"],
};
export function allows(role:unknown,action:Capability):boolean{
 return typeof role==="string"&&roles.includes(role as Role)&&rolePermissions[role as Role].includes(action);
}
export type Membership={actorId:string;workspaceId:string;role:Role;active:boolean};
// Reference policy: invoke only with a server-verified actor and trusted memberships
// in a future server implementation. No client-provided roles are security credentials.
export function authorize(actorId:string,workspaceId:string,action:Capability,memberships:readonly Membership[]):boolean{
 if(!actorId||!isWorkspaceId(workspaceId))return false;
 const matching=memberships.filter(m=>m.actorId===actorId&&m.workspaceId===workspaceId&&m.active===true);
 return matching.length===1&&allows(matching[0].role,action);
}
export function isWorkspaceId(id:string):boolean{
 return ["personal","family","business"].includes(id)||/^space-[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/.test(id);
}
export function workspaceKey(id:string):string{
 if(!isWorkspaceId(id))throw new Error("Espacio inválido.");
 return id==="personal"?"gliwy:local-demo:v1":"gliwy:space:"+id+":entries:v1";
}
export function validateWorkspace(input:Workspace,existing:readonly Workspace[]):Workspace{
 const name=input.name.trim().replace(/\s+/g," ");
 if(!isWorkspaceId(input.id)||!spaceTypes.includes(input.type))throw new Error("Tipo o identificador de espacio inválido.");
 if(name.length<2||name.length>48||/[\u0000-\u001f\u007f]/.test(name))throw new Error("Escribe un nombre de 2 a 48 caracteres.");
 if(existing.some(w=>w.id!==input.id&&w.name.toLocaleLowerCase("es")===name.toLocaleLowerCase("es")))throw new Error("Ya existe un espacio con ese nombre.");
 return {id:input.id,name,type:input.type};
}
export function decodeWorkspaces(raw:string|null):Workspace[]{
 if(raw===null)return defaultSpaces;
 const parsed:unknown=JSON.parse(raw);
 if(!Array.isArray(parsed)||parsed.length<3||parsed.length>20)throw new Error("Registro de espacios inválido.");
 const result:Workspace[]=[];
 for(const raw of parsed){
  if(!raw||typeof raw.id!=="string"||typeof raw.name!=="string"||typeof raw.type!=="string"||result.some(w=>w.id===raw.id))throw new Error("Registro de espacios inválido.");
  result.push(validateWorkspace(raw,result));
 }
 for(const original of defaultSpaces)if(!result.some(w=>w.id===original.id&&w.type===original.type))throw new Error("Falta un espacio base.");
 return result;
}
