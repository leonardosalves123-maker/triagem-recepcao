import { Link, useLocation } from 'react-router-dom'

export default function Layout({ children }) {
  const location = useLocation()

  const navItems = [
    { path: '/', label: 'Nova Triagem' },
    { path: '/clientes', label: 'Clientes' },
    { path: '/dashboard', label: 'Dashboard' },
  ]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-[#0d0d0d] text-white shadow-lg border-b border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-20">
            <div className="flex items-center gap-4">
              <img
                src="/logo.png"
                alt="PS&A Advogados"
                className="h-14 w-auto object-contain"
              />
              <div className="border-l border-gray-600 pl-4">
                <h1 className="text-sm font-semibold tracking-widest text-gray-300 uppercase">Atendimento Inicial</h1>
                <p className="text-xs text-gray-500">Sistema de Qualificação INSS</p>
              </div>
            </div>
            <nav className="flex gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                    location.pathname === item.path
                      ? 'bg-white text-[#0d0d0d]'
                      : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-[#0d0d0d] text-gray-600 text-center text-xs py-3 mt-8 border-t border-gray-800">
        Paulino, Simini &amp; Abdo Advogados — Sistema de Triagem Previdenciária
      </footer>
    </div>
  )
}
