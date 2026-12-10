export const consultaPublica = (ambiente: string) => ambiente === "producao" ? "https://www.nfse.gov.br/ConsultaPublica" : "https://www.producaorestrita.nfse.gov.br/ConsultaPublica";
export const chaveCurta = (c: string | null) => !c ? "—" : c.length > 17 ? `${c.slice(0, 17)}…` : c;
/** Remove caracteres que quebrariam o filtro "or" da consulta. */
export const termoBusca = (q: string) => q.replace(/[,()*%\\]/g, " ").trim().slice(0, 100);
