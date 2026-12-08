export function pageHead(titulo: string, descricao: string) {
  const nome = `${titulo} | Emissor NFS-e`;
  return { meta: [
    { title: nome }, { name: "description", content: descricao },
    { property: "og:title", content: nome }, { property: "og:description", content: descricao },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
    { name: "robots", content: "noindex, nofollow" },
  ] };
}
