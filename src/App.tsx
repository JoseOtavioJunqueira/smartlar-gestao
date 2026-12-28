import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import Layout from './components/Layout'
import { supabase } from './lib/supabase'
import Agenda from './pages/Agenda'
import Clientes from './pages/Clientes'
import Dashboard from './pages/Dashboard'
import Login from './pages/Login'
import NovoPedido from './pages/NovoPedido'
import PedidoDetalhe from './pages/PedidoDetalhe'
import Pedidos from './pages/Pedidos'
import Produtos from './pages/Produtos'

export default function App() {
  // undefined = ainda verificando; null = deslogado
  const [sessao, setSessao] = useState<Session | null>()

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_evento, nova) => setSessao(nova))
    return () => data.subscription.unsubscribe()
  }, [])

  if (sessao === undefined) return null
  // Sem sessão, qualquer rota mostra o login. A proteção real dos dados é o RLS.
  if (!sessao) return <Login />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="clientes" element={<Clientes />} />
        <Route path="produtos" element={<Produtos />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="pedidos/novo" element={<NovoPedido />} />
        <Route path="pedidos/:id" element={<PedidoDetalhe />} />
        <Route path="agenda" element={<Agenda />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
