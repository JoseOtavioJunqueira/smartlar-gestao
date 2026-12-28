import { NavLink, Outlet } from 'react-router'
import { supabase } from '../lib/supabase'

const MENU = [
  ['/', 'Dashboard'],
  ['/clientes', 'Clientes'],
  ['/produtos', 'Produtos'],
  ['/pedidos/novo', 'Novo Pedido'],
  ['/pedidos', 'Pedidos'],
  ['/agenda', 'Agenda'],
]

export default function Layout() {
  return (
    <div className="min-h-screen md:flex">
      <aside className="border-slate-200 bg-white p-4 max-md:border-b md:min-h-screen md:w-52 md:border-r">
        <div className="mb-3 flex items-center justify-between md:mb-6">
          <span className="text-lg font-bold text-teal-700">SmartLar</span>
          <button onClick={() => supabase.auth.signOut()} className="text-sm text-slate-500 hover:underline md:hidden">
            Sair
          </button>
        </div>
        <nav className="flex gap-1 max-md:overflow-x-auto md:flex-col">
          {MENU.map(([rota, nome]) => (
            <NavLink
              key={rota}
              to={rota}
              end={rota === '/' || rota === '/pedidos'}
              className={({ isActive }) =>
                `rounded-md px-3 py-2 text-sm whitespace-nowrap ${isActive ? 'bg-teal-50 font-medium text-teal-800' : 'text-slate-600 hover:bg-slate-100'}`
              }
            >
              {nome}
            </NavLink>
          ))}
        </nav>
        <button onClick={() => supabase.auth.signOut()} className="mt-8 px-3 text-sm text-slate-500 hover:underline max-md:hidden">
          Sair
        </button>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
