export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      auditoria: {
        Row: {
          acao: string
          alteracoes: Json | null
          cliente_id: string | null
          descricao: string | null
          id: number
          quando: string
          registro_id: string | null
          tabela: string
        }
        ComputedFields: never
        Insert: {
          acao: string
          alteracoes?: Json | null
          cliente_id?: string | null
          descricao?: string | null
          id?: never
          quando?: string
          registro_id?: string | null
          tabela: string
        }
        Update: {
          acao?: string
          alteracoes?: Json | null
          cliente_id?: string | null
          descricao?: string | null
          id?: never
          quando?: string
          registro_id?: string | null
          tabela?: string
        }
        Relationships: []
      }
      certificados: {
        Row: {
          arquivo_path: string
          ativo: boolean
          cliente_id: string
          cnpj_titular: string
          criado_em: string
          id: string
          senha_cifrada: string
          titular_nome: string | null
          valido_ate: string
          valido_de: string | null
        }
        ComputedFields: never
        Insert: {
          arquivo_path: string
          ativo?: boolean
          cliente_id: string
          cnpj_titular: string
          criado_em?: string
          id?: string
          senha_cifrada: string
          titular_nome?: string | null
          valido_ate: string
          valido_de?: string | null
        }
        Update: {
          arquivo_path?: string
          ativo?: boolean
          cliente_id?: string
          cnpj_titular?: string
          criado_em?: string
          id?: string
          senha_cifrada?: string
          titular_nome?: string | null
          valido_ate?: string
          valido_de?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "certificados_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      clientes: {
        Row: {
          aliquota_estadual: number | null
          aliquota_federal: number | null
          aliquota_municipal: number | null
          aliquota_tributos_aproximada: number
          ativo: boolean
          atualizado_em: string
          bairro: string | null
          cep: string | null
          cnpj: string
          cod_municipio_ibge: number
          codigo_nbs: string | null
          codigo_tributacao_municipal: string | null
          codigo_tributacao_nacional: string
          criado_em: string
          descricao_modelo: string
          destacar_ibscbs: boolean
          email: string | null
          ibscbs_cclasstrib: string
          ibscbs_cindop: string | null
          ibscbs_cst: string
          id: string
          inscricao_municipal: string | null
          iss_retido: boolean
          liberado_em: string | null
          logradouro: string | null
          numero: string | null
          piscofins_cst: string
          proximo_numero_dps: number
          razao_social: string
          regime: string
          serie_dps: string
          status_emissao: string
          telefone: string | null
          tp_ret_pis_cofins: string
          uf: string
          usar_leiaute_nt009: boolean
        }
        ComputedFields: never
        Insert: {
          aliquota_estadual?: number | null
          aliquota_federal?: number | null
          aliquota_municipal?: number | null
          aliquota_tributos_aproximada?: number
          ativo?: boolean
          atualizado_em?: string
          bairro?: string | null
          cep?: string | null
          cnpj: string
          cod_municipio_ibge: number
          codigo_nbs?: string | null
          codigo_tributacao_municipal?: string | null
          codigo_tributacao_nacional: string
          criado_em?: string
          descricao_modelo?: string
          destacar_ibscbs?: boolean
          email?: string | null
          ibscbs_cclasstrib?: string
          ibscbs_cindop?: string | null
          ibscbs_cst?: string
          id?: string
          inscricao_municipal?: string | null
          iss_retido?: boolean
          liberado_em?: string | null
          logradouro?: string | null
          numero?: string | null
          piscofins_cst?: string
          proximo_numero_dps?: number
          razao_social: string
          regime?: string
          serie_dps?: string
          status_emissao?: string
          telefone?: string | null
          tp_ret_pis_cofins?: string
          uf: string
          usar_leiaute_nt009?: boolean
        }
        Update: {
          aliquota_estadual?: number | null
          aliquota_federal?: number | null
          aliquota_municipal?: number | null
          aliquota_tributos_aproximada?: number
          ativo?: boolean
          atualizado_em?: string
          bairro?: string | null
          cep?: string | null
          cnpj?: string
          cod_municipio_ibge?: number
          codigo_nbs?: string | null
          codigo_tributacao_municipal?: string | null
          codigo_tributacao_nacional?: string
          criado_em?: string
          descricao_modelo?: string
          destacar_ibscbs?: boolean
          email?: string | null
          ibscbs_cclasstrib?: string
          ibscbs_cindop?: string | null
          ibscbs_cst?: string
          id?: string
          inscricao_municipal?: string | null
          iss_retido?: boolean
          liberado_em?: string | null
          logradouro?: string | null
          numero?: string | null
          piscofins_cst?: string
          proximo_numero_dps?: number
          razao_social?: string
          regime?: string
          serie_dps?: string
          status_emissao?: string
          telefone?: string | null
          tp_ret_pis_cofins?: string
          uf?: string
          usar_leiaute_nt009?: boolean
        }
        Relationships: []
      }
      layouts: {
        Row: {
          aba: string | null
          atualizado_em: string
          cliente_id: string
          coluna_identificador: string
          competencia_origem: string
          criado_em: string
          id: string
          linha_cabecalho: number
          mapeamento: NonNullable<Json>
          multiplas_por_identificador: boolean
          nome: string
          regras: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          aba?: string | null
          atualizado_em?: string
          cliente_id: string
          coluna_identificador: string
          competencia_origem?: string
          criado_em?: string
          id?: string
          linha_cabecalho?: number
          mapeamento?: NonNullable<Json>
          multiplas_por_identificador?: boolean
          nome?: string
          regras?: NonNullable<Json>
        }
        Update: {
          aba?: string | null
          atualizado_em?: string
          cliente_id?: string
          coluna_identificador?: string
          competencia_origem?: string
          criado_em?: string
          id?: string
          linha_cabecalho?: number
          mapeamento?: NonNullable<Json>
          multiplas_por_identificador?: boolean
          nome?: string
          regras?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "layouts_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: true
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      lotes: {
        Row: {
          ambiente: string
          amostra: boolean
          aprovado_em: string | null
          arquivo_nome: string
          arquivo_path: string
          cliente_id: string
          competencia: string | null
          concluido_em: string | null
          criado_em: string
          emitidas: number
          id: string
          iniciado_em: string | null
          mensagem: string | null
          pendencias: number | null
          planilha_resultado_path: string | null
          rejeitadas: number
          relatorio_path: string | null
          status: string
          total_linhas: number | null
          tributacao: Json | null
          validas: number | null
          valor_total: number | null
          zip_path: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          amostra?: boolean
          aprovado_em?: string | null
          arquivo_nome: string
          arquivo_path: string
          cliente_id: string
          competencia?: string | null
          concluido_em?: string | null
          criado_em?: string
          emitidas?: number
          id?: string
          iniciado_em?: string | null
          mensagem?: string | null
          pendencias?: number | null
          planilha_resultado_path?: string | null
          rejeitadas?: number
          relatorio_path?: string | null
          status?: string
          total_linhas?: number | null
          tributacao?: Json | null
          validas?: number | null
          valor_total?: number | null
          zip_path?: string | null
        }
        Update: {
          ambiente?: string
          amostra?: boolean
          aprovado_em?: string | null
          arquivo_nome?: string
          arquivo_path?: string
          cliente_id?: string
          competencia?: string | null
          concluido_em?: string | null
          criado_em?: string
          emitidas?: number
          id?: string
          iniciado_em?: string | null
          mensagem?: string | null
          pendencias?: number | null
          planilha_resultado_path?: string | null
          rejeitadas?: number
          relatorio_path?: string | null
          status?: string
          total_linhas?: number | null
          tributacao?: Json | null
          validas?: number | null
          valor_total?: number | null
          zip_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "lotes_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      notas: {
        Row: {
          ambiente: string
          chave_acesso: string | null
          cliente_id: string
          competencia: string | null
          criado_em: string
          dados: NonNullable<Json>
          id: string
          id_dps: string | null
          id_externo: string
          linha_planilha: number | null
          lote_id: string
          mensagem: string | null
          numero_dps: number | null
          numero_nfse: string | null
          pdf_path: string | null
          processado_em: string | null
          serie: string | null
          status: string
          tentativas: number
          tomador_documento: string | null
          tomador_nome: string | null
          valor: number | null
          xml_path: string | null
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          chave_acesso?: string | null
          cliente_id: string
          competencia?: string | null
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          id_dps?: string | null
          id_externo: string
          linha_planilha?: number | null
          lote_id: string
          mensagem?: string | null
          numero_dps?: number | null
          numero_nfse?: string | null
          pdf_path?: string | null
          processado_em?: string | null
          serie?: string | null
          status?: string
          tentativas?: number
          tomador_documento?: string | null
          tomador_nome?: string | null
          valor?: number | null
          xml_path?: string | null
        }
        Update: {
          ambiente?: string
          chave_acesso?: string | null
          cliente_id?: string
          competencia?: string | null
          criado_em?: string
          dados?: NonNullable<Json>
          id?: string
          id_dps?: string | null
          id_externo?: string
          linha_planilha?: number | null
          lote_id?: string
          mensagem?: string | null
          numero_dps?: number | null
          numero_nfse?: string | null
          pdf_path?: string | null
          processado_em?: string | null
          serie?: string | null
          status?: string
          tentativas?: number
          tomador_documento?: string | null
          tomador_nome?: string | null
          valor?: number | null
          xml_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "notas_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notas_lote_id_fkey"
            columns: ["lote_id"]
            isOneToOne: false
            referencedRelation: "lotes"
            referencedColumns: ["id"]
          },
        ]
      }
      sequencia_dps: {
        Row: {
          ambiente: string
          cliente_id: string
          serie: string
          ultimo: number
        }
        ComputedFields: never
        Insert: {
          ambiente: string
          cliente_id: string
          serie: string
          ultimo: number
        }
        Update: {
          ambiente?: string
          cliente_id?: string
          serie?: string
          ultimo?: number
        }
        Relationships: [
          {
            foreignKeyName: "sequencia_dps_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_certificados: {
        Row: {
          ativo: boolean | null
          cliente_id: string | null
          cnpj_titular: string | null
          criado_em: string | null
          dias_para_vencer: number | null
          id: string | null
          razao_social: string | null
          situacao: string | null
          titular_nome: string | null
          valido_ate: string | null
          valido_de: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "certificados_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
      v_certificados_vencendo: {
        Row: {
          ativo: boolean | null
          cliente_id: string | null
          cnpj_titular: string | null
          criado_em: string | null
          dias_para_vencer: number | null
          id: string | null
          razao_social: string | null
          situacao: string | null
          titular_nome: string | null
          valido_ate: string | null
          valido_de: string | null
        }
        ComputedFields: never
        Relationships: [
          {
            foreignKeyName: "certificados_cliente_id_fkey"
            columns: ["cliente_id"]
            isOneToOne: false
            referencedRelation: "clientes"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      proximo_numero_dps: {
        Args: {
          p_ambiente: string
          p_cliente: string
          p_minimo?: number
          p_serie: string
        }
        Returns: number
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
