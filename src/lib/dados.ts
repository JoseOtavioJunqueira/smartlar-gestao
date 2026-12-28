import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import type { Status } from './tipos'

interface Resposta<T> {
  data: T | null
  error: { message: string; code?: string } | null
}

/** Traduz os erros do banco. P0001 são as mensagens que nós mesmos escrevemos nos triggers. */
export function mensagemDeErro(erro: { message: string; code?: string }) {
  if (erro.code === 'P0001') return erro.message
  if (erro.code === '23505') return 'Já existe um cadastro com esses dados.'
  if (erro.code === '23514') return 'Algum campo está com valor inválido. Confira e tente de novo.'
  if (/fetch|network/i.test(erro.message)) return 'Sem conexão com o servidor. Verifique sua internet e tente de novo.'
  return `Não foi possível concluir: ${erro.message}`
}

/** Executa uma consulta e controla carregando/erro. A função precisa ser estável (useCallback ou fora do componente). */
export function useConsulta<T>(consulta: () => PromiseLike<Resposta<T>>) {
  const [estado, setEstado] = useState<{ dados: T | null; erro: string | null }>({ dados: null, erro: null })
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    let ativo = true // ignora resposta atrasada se a tela já mudou
    consulta().then(({ data, error }) => {
      if (ativo) setEstado(error ? { dados: null, erro: mensagemDeErro(error) } : { dados: data, erro: null })
    })
    return () => {
      ativo = false
    }
  }, [consulta, versao])

  const recarregar = useCallback(() => setVersao((v) => v + 1), [])
  return { ...estado, recarregar }
}

/** Muda o status. Devolve a mensagem de erro, ou null se deu certo. */
export async function mudarStatus(
  id: string,
  atual: Status,
  novo: Status,
  extra: { tecnico_id?: string; data_instalacao?: string } = {},
) {
  // O filtro pelo status atual detecta quando outra pessoa mudou o pedido antes.
  const { data, error } = await supabase
    .from('pedidos')
    .update({ status: novo, ...extra })
    .eq('id', id)
    .eq('status', atual)
    .select('id')
  if (error) return mensagemDeErro(error)
  return data.length === 0 ? 'Este pedido foi alterado em outra tela. Atualize a página.' : null
}
