import { layoutInicial, mapearColunas, type Prestador, type LayoutForm } from "@/lib/emissor/layouts";
export const clienteLayout: Prestador = { id: "bc9bdf80-03a3-4be5-9d14-69e1d8e55566", razao_social: "Cliente de teste", cnpj: "11222333000181", cod_municipio_ibge: 3550308, uf: "SP", codigo_tributacao_nacional: "08.01.01", descricao_modelo: "Serviço em {mes}/{ano}{aluno}. Lei 12.741: R$ {valor_tributos} ({aliquota}%)", aliquota_tributos_aproximada: 8.5, iss_retido: false, regime: "simples_nacional" };
export function layoutValido(): LayoutForm {
  const f = mapearColunas(layoutInicial(clienteLayout.id), ["CPF", "Nome", "Valor", "Aluno", "Mês", "Descrição", "Status"]);
  return { ...f, coluna_identificador: "CPF", mapeamento: { CPF: "cpf_cnpj_tomador", Nome: "nome_tomador", Valor: "valor", Aluno: "aluno", "Mês": "competencia", "Descrição": "descricao", Status: "ignorar" } };
}
export const exemploLayout = { CPF: "12345678901", Nome: "Tomador de teste", Valor: "1.000,00", Aluno: "ANA", "Mês": "12/2026", "Descrição": "Mensalidade", Status: "Ativo" };