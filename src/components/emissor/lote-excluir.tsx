import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel } from "@/components/ui/alert-dialog";
import { excluirLote } from "@/lib/emissor/lotes.functions";
import { competencia, statusLote } from "@/lib/emissor/format";
import { statusPermiteExcluirLote, type Lote } from "@/lib/emissor/lotes";

export function LoteExcluir({ lote, cliente, icone = false, disabled = false, onSuccess }: {
  lote: Pick<Lote, "id" | "competencia" | "total_linhas" | "status">; cliente: string; icone?: boolean; disabled?: boolean; onSuccess: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const remove = useServerFn(excluirLote); const cache = useQueryClient();
  const mutation = useMutation({ mutationFn: (input: { data: { id: string } }) => remove(input), onSuccess: async () => {
    setOpen(false);
    cache.removeQueries({ queryKey: ["lote", lote.id], exact: true });
    await onSuccess();
    await Promise.all(["lotes", "painel", "auditoria", "notas"].map(key => cache.invalidateQueries({ queryKey: [key] })));
  } });
  if (!statusPermiteExcluirLote(lote.status)) return null;
  return <>
    <Button type="button" variant={icone ? "ghost" : "outline"} size={icone ? "icon" : "default"} className={icone ? "lote-delete-icon" : "btn-danger-outline"} title="Excluir lote" aria-label="Excluir lote" disabled={disabled || mutation.isPending} onClick={e => { e.stopPropagation(); mutation.reset(); setOpen(true); }}><Trash2/>{!icone && "Excluir lote"}</Button>
    <AlertDialog open={open} onOpenChange={value => { if (!mutation.isPending) setOpen(value); }}>
      <AlertDialogContent>
        <AlertDialogHeader><AlertDialogTitle>Excluir este lote?</AlertDialogTitle><AlertDialogDescription>Lote de {cliente} · competência {lote.competencia ? competencia(lote.competencia) : "—"} · {lote.total_linhas ?? "—"} linhas · {statusLote[lote.status] ?? lote.status}. O lote, as notas não enviadas e a planilha enviada serão apagados. Esta ação não pode ser desfeita.</AlertDialogDescription></AlertDialogHeader>
        {mutation.error && <div className="notice notice-danger" role="alert">{mutation.error instanceof Error ? mutation.error.message : "Não foi possível excluir o lote."}</div>}
        <AlertDialogFooter><AlertDialogCancel disabled={mutation.isPending}>Cancelar</AlertDialogCancel><Button type="button" variant="destructive" disabled={mutation.isPending} onClick={() => mutation.mutate({ data: { id: lote.id } })}>{mutation.isPending ? "Excluindo…" : "Excluir lote"}</Button></AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </>;
}