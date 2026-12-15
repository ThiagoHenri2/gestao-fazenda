import { useState } from 'react'
import { AuthProvider, useAuth } from './AuthContext'
import { LoginScreen } from './LoginScreen'
import { AquisicaoPanel } from './AquisicaoPanel'
import { VendasPanel } from './VendasPanel'
import { DespesasPanel } from './DespesasPanel'
import { PesagemEstoquePanel } from './PesagemEstoquePanel'
import { RelatoriosPanel } from './RelatoriosPanel'
import { FazendasPanel } from './FazendasPanel'
import { UsuariosPanel } from './UsuariosPanel'
import { MinhaContaPanel } from './MinhaContaPanel'

type TopTab = 'lancamentos' | 'relatorios' | 'fazendas' | 'usuarios' | 'conta'
type LancamentoTab = 'aquisicao' | 'despesas' | 'vendas' | 'pesagem'

function Shell() {
  const { profile, signOut } = useAuth()
  const [topTab, setTopTab] = useState<TopTab>('lancamentos')
  const [lancamentoTab, setLancamentoTab] = useState<LancamentoTab>('aquisicao')

  if (!profile) return null
  const isAdmin = profile.role === 'admin'

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-title">Gestão de Fazenda</span>
        <div className="app-header-user">
          <span>{profile.username}</span>
          <button className="btn-link" onClick={() => signOut()}>
            Sair
          </button>
        </div>
      </header>

      <nav className="top-nav">
        <button className={topTab === 'lancamentos' ? 'active' : ''} onClick={() => setTopTab('lancamentos')}>
          Lançamentos
        </button>
        <button className={topTab === 'relatorios' ? 'active' : ''} onClick={() => setTopTab('relatorios')}>
          Relatórios
        </button>
        {isAdmin && (
          <button className={topTab === 'fazendas' ? 'active' : ''} onClick={() => setTopTab('fazendas')}>
            Fazendas
          </button>
        )}
        {isAdmin && (
          <button className={topTab === 'usuarios' ? 'active' : ''} onClick={() => setTopTab('usuarios')}>
            Usuários
          </button>
        )}
        <button className={topTab === 'conta' ? 'active' : ''} onClick={() => setTopTab('conta')}>
          Minha conta
        </button>
      </nav>

      <main className="app-main">
        {topTab === 'lancamentos' && (
          <>
            <nav className="sub-nav">
              <button className={lancamentoTab === 'aquisicao' ? 'active' : ''} onClick={() => setLancamentoTab('aquisicao')}>
                Aquisição
              </button>
              <button className={lancamentoTab === 'despesas' ? 'active' : ''} onClick={() => setLancamentoTab('despesas')}>
                Despesas
              </button>
              <button className={lancamentoTab === 'vendas' ? 'active' : ''} onClick={() => setLancamentoTab('vendas')}>
                Vendas
              </button>
              <button className={lancamentoTab === 'pesagem' ? 'active' : ''} onClick={() => setLancamentoTab('pesagem')}>
                Pesagem de estoque
              </button>
            </nav>
            {lancamentoTab === 'aquisicao' && <AquisicaoPanel />}
            {lancamentoTab === 'despesas' && <DespesasPanel />}
            {lancamentoTab === 'vendas' && <VendasPanel />}
            {lancamentoTab === 'pesagem' && <PesagemEstoquePanel />}
          </>
        )}
        {topTab === 'relatorios' && <RelatoriosPanel />}
        {topTab === 'fazendas' && isAdmin && <FazendasPanel />}
        {topTab === 'usuarios' && isAdmin && <UsuariosPanel />}
        {topTab === 'conta' && <MinhaContaPanel />}
      </main>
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
