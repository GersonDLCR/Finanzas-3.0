import type { SVGProps } from "react";

const paths:Record<string,string>={
 home:"M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
 wallet:"M20 7H5a2 2 0 0 1 0-4h12l3 4v13H5a2 2 0 0 1-2-2V5m17 6h-5a2 2 0 0 0 0 4h5",
 swap:"M3 7h17l-4-4M21 17H4l4 4M20 7l-4 4M4 17l4-4",
 work:"M7 7V4h10v3M3 7h18v13H3Zm0 6h18m-11 0v2h4v-2",
 car:"M5 17H3V10l3-5h12l3 5v7h-2m-14 0h14M5 17v3m14-3v3M3 10h18M6 14h2m8 0h2",
 card:"M3 5h18v14H3Zm0 5h18M6 15h4",
 bank:"m3 9 9-6 9 6ZM5 9v9m5-9v9m4-9v9m5-9v9M3 21h18",
 target:"M12 3a9 9 0 1 0 9 9M12 7a5 5 0 1 0 5 5m-5 0 9-9m-4 0h4v4",
 chart:"M3 3v18h18M7 16l4-5 4 2 6-7",
 calendar:"M4 5h16v16H4ZM8 3v4m8-4v4M4 10h16m-12 4h1m3 0h1m3 0h1",
 bell:"M18 8a6 6 0 0 0-12 0c0 5-2 7-2 7h16s-2-2-2-7m-8 11a2 2 0 0 0 4 0",
 settings:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
 search:"M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 6 6",
 plus:"M12 5v14M5 12h14",
 moon:"M21 13a9 9 0 1 1-10-10 7 7 0 0 0 10 10Z",
 sun:"M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Zm0-5v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2",
 menu:"M4 6h16M4 12h16M4 18h16",chevron:"m9 6 6 6-6 6",
 close:"m6 6 12 12M18 6 6 18",arrowUp:"m7 17 10-10M7 7h10v10",arrowDown:"m17 7-10 10M7 7v10h10",
 download:"M12 3v12m-5-5 5 5 5-5M4 17v4h16v-4",
 shield:"m12 3 8 4v5c0 5-4 8-8 10-4-2-8-5-8-10V7Zm-4 9 3 3 5-6",
 list:"M5 5h14v14H5Zm3 4h8m-8 3h8m-8 3h5",
};
export default function Icon({name,...props}:SVGProps<SVGSVGElement>&{name:string}){
 return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...props}><path d={paths[name]??paths.list}/></svg>;
}
