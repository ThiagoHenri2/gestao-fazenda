import { lazy, Suspense, useState } from 'react'
import { Menu } from 'lucide-react'
import { AuthProvider, useAuth } from './AuthContext'
import { LoginScreen } from './LoginScreen'
import { Sidebar, type ViewKey } from './Sidebar'
import { AquisicaoPanel } from './AquisicaoPanel'
import { VendasPanel } from './VendasPanel'
import { DespesasPanel } from './DespesasPanel'
import { PesagemEstoquePanel } from './PesagemEstoquePanel'
import type { ReportTab } from './RelatoriosPanel'
import { FazendasPanel } from './FazendasPanel'
import { UsuariosPanel } from './UsuariosPanel'
import { MinhaContaPanel } from './MinhaContaPanel'

// Carregado sob demanda: isola o recharts (lib de gráficos) do bundle inicial da tela de login.
const RelatoriosPanel = lazy(() => import('./RelatoriosPanel').then((m) => ({ default: m.RelatoriosPanel })))

function Shell() {
  const { profile, signOut } = useAuth()
  const [view, setView] = useState<ViewKey>('lanc-aquisicao')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  if (!profile) return null
  const isAdmin = profile.role === 'admin'

  function navigate(next: ViewKey) {
    setView(next)
    setSidebarOpen(false)
  }

  return (
    <div className="app-shell">
      <Sidebar
        activeView={view}
        onNavigate={navigate}
        isAdmin={isAdmin}
        username={profile.username}
        onSignOut={() => signOut()}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />
      {sidebarOpen && <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />}

      <div className="app-content-wrap">
        <header className="content-header">
          <button className="hamburger-btn" aria-label="Abrir menu" onClick={() => setSidebarOpen(true)}>
            <Menu size={22} />
          </button>
          <span className="content-header-title">Gestão de Fazenda</span>
        </header>

        <main className="app-main">
          {view === 'lanc-aquisicao' && <AquisicaoPanel />}
          {view === 'lanc-despesas' && <DespesasPanel />}
          {view === 'lanc-vendas' && <VendasPanel />}
          {view === 'lanc-pesagem' && <PesagemEstoquePanel />}
          {view.startsWith('rel-') && (
            <Suspense fallback={<p className="hint">Carregando relatórios…</p>}>
              <RelatoriosPanel tab={view.slice(4) as ReportTab} />
            </Suspense>
          )}
          {view === 'fazendas' && isAdmin && <FazendasPanel />}
          {view === 'usuarios' && isAdmin && <UsuariosPanel />}
          {view === 'conta' && <MinhaContaPanel />}
        </main>
      </div>
    </div>
  )
}

function Gate() {
  const { loading, profile } = useAuth()
  if (loading) return <div className="full-screen-message">Carregando…</div>
  if (!profile) return <LoginScreen />
  return <Shell />
}

export default function App() {
  return (
    <AuthProvider>
      <Gate />
    </AuthProvider>
  )
}
