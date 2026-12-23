// Fail-closed interface. No provider, endpoint or credentials configured.
// A future server-only adapter needs official contracts, private authorization,
// transient credentials and explicit user consent. Never persist SOL credentials.
export const taxServices={
 sire:{name:"SIRE · Compras y ventas",enabled:false},
 honoraria:{name:"Recibos por honorarios electrónicos",enabled:false},
 documents:{name:"Comprobantes electrónicos",enabled:false},
 obligations:{name:"Obligaciones y consultas",enabled:false}
} as const;
export type TaxService=keyof typeof taxServices;
export function requestTaxService(service:TaxService):never{
 if(!Object.hasOwn(taxServices,service))throw Error("Servicio desconocido.");
 throw Error("Conexión oficial no habilitada. No se enviaron datos ni se solicitaron credenciales.");
}
