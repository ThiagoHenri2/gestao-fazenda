import type { ComponentType } from 'react'
import {
  ShoppingCart,
  Receipt,
  Truck,
  Scale,
  Boxes,
  TrendingUp,
  LogIn,
  Building2,
  Users,
  UserCircle,
  LogOut,
  X,
} from 'lucide-react'

export type ViewKey =
  | 'lanc-aquisicao'
  | 'lanc-despesas'
  | 'lanc-vendas'
  | 'lanc-pesagem'
  | 'rel-estoque'
  | 'rel-despesas'
  | 'rel-vendas'
  | 'rel-entradas'
  | 'fazendas'
  | 'usuarios'
  | 'conta'

type NavItem = { key: ViewKey; label: string; icon: ComponentType<{ size?: number }> }
type NavGroup = { title: string; adminOnly?: boolean; items: NavItem[] }

const NAV_GROUPS: NavGroup[] = [
  {
    title: 'Lançamentos',
    items: [
      { key: 'lanc-aquisicao', label: 'Aquisição', icon: ShoppingCart },
      { key: 'lanc-despesas', label: 'Despesas', icon: Receipt },
      { key: 'lanc-vendas', label: 'Vendas', icon: Truck },
      { key: 'lanc-pesagem', label: 'Pesagem de estoque', icon: Scale },
    ],
  },
  {
    title: 'Relatórios',
    items: [
      { key: 'rel-estoque', label: 'Estoque', icon: Boxes },
      { key: 'rel-despesas', label: 'Despesas destrinchadas', icon: Receipt },
      { key: 'rel-vendas', label: 'Vendas destrinchadas', icon: TrendingUp },
      { key: 'rel-entradas', label: 'Entradas destrinchadas', icon: LogIn },
    ],
  },
  {
    title: 'Administração',
    adminOnly: true,
    items: [
      { key: 'fazendas', label: 'Fazendas', icon: Building2 },
      { key: 'usuarios', label: 'Usuários', icon: Users },
    ],
  },
]

type SidebarProps = {
  activeView: ViewKey
  onNavigate: (view: ViewKey) => void
  isAdmin: boolean
  username: string
  onSignOut: () => void
  open: boolean
  onClose: () => void
}

export function Sidebar({ activeView, onNavigate, isAdmin, username, onSignOut, open, onClose }: SidebarProps) {
  return (
    <aside className={`sidebar${open ? ' sidebar-open' : ''}`}>
      <div className="sidebar-brand">
        <span className="sidebar-brand-icon">🐄</span>
        <span>Gestão de Fazenda</span>
        <button className="sidebar-close-btn" aria-label="Fechar menu" onClick={onClose}>
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar-nav">
        {NAV_GROUPS.filter((group) => !group.adminOnly || isAdmin).map((group) => (
          <div className="sidebar-group" key={group.title}>
            <div className="sidebar-group-title">{group.title}</div>
            {group.items.map((item) => {
              const Icon = item.icon
              const active = activeView === item.key
              return (
                <button
                  key={item.key}
                  className={`sidebar-item${active ? ' active' : ''}`}
                  onClick={() => onNavigate(item.key)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </button>
              )
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-footer">
        <button
          className={`sidebar-item${activeView === 'conta' ? ' active' : ''}`}
          onClick={() => onNavigate('conta')}
        >
          <UserCircle size={18} />
          <span>{username}</span>
        </button>
        <button className="sidebar-item sidebar-signout" onClick={onSignOut}>
          <LogOut size={18} />
          <span>Sair</span>
        </button>
      </div>
    </aside>
  )
}
