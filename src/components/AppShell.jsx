
import { motion } from 'framer-motion'
import {
  Landmark,
  ChevronRight,
  LayoutDashboard,
  Layers3,
  ClipboardCheck,
  Users,
  LogOut
} from 'lucide-react'

import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate
} from 'react-router-dom'

const nav = [
  {
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/dashboard',
    roles: ['MAKER', 'CHECKER']
  },
  {
    label: 'Scheme Master',
    icon: Layers3,
    path: '/schemes',
    roles: ['MAKER']
  },
  // {
  //   label: 'Checker Approval Queue',
  //   icon: ClipboardCheck,
  //   path: '/checker/queue',
  //   roles: ['CHECKER']
  // },
  {
    label: 'Customer Master',
    icon: Users,
    path: '/customers',
    roles: ['MAKER']
  },
  {
    label: 'Scheme Approvals',
    icon: ClipboardCheck,
    path: '/checker/schemes',
    roles: ['CHECKER']
  },
  {
    label: 'Customer Approvals',
    icon: Users,
    path: '/checker/customers',
    roles: ['CHECKER']
  },
]

function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map(part => part.charAt(0).toUpperCase())
    .join('')
}

function getPageTitle(pathname, role) {
  if (pathname.startsWith('/checker/review')) {
    return 'Checker Review'
  }

  if (pathname.startsWith('/checker/queue')) {
    return 'Checker Approval Queue'
  }

  if (pathname.startsWith('/schemes/new')) {
    return 'Create Scheme'
  }

  if (pathname.match(/^\/schemes\/[^/]+\/edit$/)) {
    return 'Edit Scheme'
  }

  if (pathname.startsWith('/schemes/')) {
    return 'Scheme Details'
  }

  if (pathname.startsWith('/schemes')) {
    return 'Scheme Master'
  }

  if (pathname === '/customers/new') return 'Create Customer'

  if (/^\/customers\/[^/]+\/edit$/.test(pathname)) return 'Modify Customer'

  if (/^\/customers\/[^/]+$/.test(pathname)) return 'Customer Details'

  if (pathname.startsWith('/customers')) {
    return 'Customer Master'
  }

  if (pathname.startsWith('/accounts')) {
    return 'Account Master'
  }

  if (pathname.startsWith('/reports')) {
    return 'Reports'
  }

  if (pathname.startsWith('/settings')) {
    return 'Settings'
  }

  if (pathname.startsWith('/dashboard')) {
    return role === 'CHECKER'
      ? 'Checker Dashboard'
      : 'Maker Dashboard'
  }
  if (pathname.startsWith('/checker/customer-review')) {
    return 'Customer Checker Review'
  }

  if (pathname.startsWith('/checker/review')) {
    return 'Scheme Checker Review'
  }

  if (pathname.startsWith('/checker/customers')) {
    return 'Customer Approval Queue'
  }

  if (
    pathname.startsWith('/checker/schemes') ||
    pathname.startsWith('/checker/queue')
  ) {
    return 'Scheme Approval Queue'
  }

  return 'Workspace'
}

export default function AppShell({
  currentUser,
  onLogout,
  overlays
}) {
  const navigate = useNavigate()
  const location = useLocation()

  const visibleNav = nav.filter(item =>
    item.roles.includes(currentUser?.role)
  )

  const pageTitle = getPageTitle(
    location.pathname,
    currentUser?.role
  )

  const handleLogout = () => {
    if (onLogout) {
      onLogout()
    }

    navigate('/login', { replace: true })
  }

  return (
    <div className="app-root">

      {/* Top Header */}
      <header className="topbar">

        <div className="brand">
          <div className="brand-mark">
            <Landmark size={21} />
          </div>

          <div>
            <strong>UFC</strong>
            <span>Unified Fund Control</span>
          </div>
        </div>

        <div className="topbar-right">

          {/* <span className="environment">
            DEVELOPMENT
          </span> */}

          {/* User Profile */}
          <div className="profile">

            <div className="avatar">
              {getInitials(currentUser?.name)}
            </div>

            <div className="profile-details">
              <b>{currentUser?.name}</b>
              <small>
                {currentUser?.role} · Demo user
              </small>
            </div>

            <button
              type="button"
              className="logout-button"
              onClick={handleLogout}
              title="Logout"
            >
              <LogOut size={16} />
              <span>Logout</span>
            </button>

          </div>
        </div>
      </header>

      {/* Main Application Body */}
      <div className="app-body">

        {/* Sidebar */}
        <aside className="sidebar">

          {/* <div className="workspace-label">
            WORKSPACE
          </div> */}

          <nav className="sidebar-navigation">

            {visibleNav.map(({ label, icon: Icon, path }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/dashboard'}
                className={({ isActive }) =>
                  `nav-item ${isActive ? 'selected' : ''}`
                }
              >
                <Icon size={17} />

                <span>{label}</span>

                {label === 'Master Management' && (
                  <ChevronRight
                    className="nav-chevron"
                    size={15}
                  />
                )}
              </NavLink>
            ))}

          </nav>

          {/* Sidebar Footer */}
          {/* <div className="sidebar-bottom">
            <div className="secure-dot" />
            Secure banking workspace
            <small>Version 1.0.0</small>
          </div> */}

        </aside>

        {/* Main Content */}
        <main className="main-area">

          {/* Breadcrumb */}
          <div className="breadcrumb">

            <span>UFC</span>

            <ChevronRight size={14} />

            <span>Workspace</span>

            <ChevronRight size={14} />

            <b>{pageTitle}</b>

          </div>

          {/* Route Content */}
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
          >
            <main className="main-content">
              <Outlet />
            </main>
            {/* <Outlet /> */}
          </motion.div>

          {overlays}

          {/* Page Footer */}
          <footer className="page-footer">
            <span>
              © 2026 UFC · Unified Fund Control
            </span>

            <span>
              IDBI BANK Limited.
            </span>
          </footer>

        </main>
      </div>
    </div>
  )
}
