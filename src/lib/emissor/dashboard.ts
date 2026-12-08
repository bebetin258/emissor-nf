export interface ClientePainel { id: string; razao_social: string; ativo: boolean }
export interface NotaPainel { status: string; processado_em: string | null; valor: number; ambiente: string }
export interface LotePainel {
  id: string; cliente_id: string; razao_social: string; status: string; validas: number; emitidas: number;
  pendencias: number; valor_total: number; ambiente: string; competencia: string; criado_em: string;
}
export interface CertificadoPainel { cliente_id: string }
export interface VencimentoPainel { cliente_id: string; razao_social: string; situacao: string; dias_para_vencer: number }
export interface DadosPainel {
  clientes: ClientePainel[]; notas: NotaPainel[]; lotes: LotePainel[];
  certificados: CertificadoPainel[]; vencimentos: VencimentoPainel[];
}
export function indicadores(dados: DadosPainel, agora: Date) {
  const inicio = new Date(agora.getFullYear(), agora.getMonth(), 1).getTime();
  const fim = new Date(agora.getFullYear(), agora.getMonth() + 1, 1).getTime();
  const emitidas = dados.notas.filter(n => {
    if (n.status !== "emitida" || !n.processado_em) return false;
    const instante = new Date(n.processado_em).getTime();
    return instante >= inicio && instante < fim;
  });
  const aguardando = dados.lotes.filter(l => l.status === "aguardando_aprovacao");
  return {
    clientesAtivos: dados.clientes.filter(c => c.ativo).length,
    notasEmitidas: emitidas.length,
    producao: emitidas.filter(n => n.ambiente === "producao").reduce((s, n) => s + n.valor, 0),
    homologacao: emitidas.filter(n => n.ambiente === "homologacao").reduce((s, n) => s + n.valor, 0),
    aguardando: aguardando.length,
    notasAguardando: aguardando.reduce((s, l) => s + l.validas, 0),
    valorAguardando: aguardando.reduce((s, l) => s + l.valor_total, 0),
    pendencias: aguardando.reduce((s, l) => s + l.pendencias, 0),
  };
}
export function clientesSemCertificado(dados: DadosPainel) {
  const certificados = new Set(dados.certificados.map(c => c.cliente_id));
  return dados.clientes.filter(c => c.ativo && !certificados.has(c.id));
}
export function ultimosLotes(lotes: LotePainel[]) {
  return [...lotes].sort((a, b) => new Date(b.criado_em).getTime() - new Date(a.criado_em).getTime()).slice(0, 10);
}
