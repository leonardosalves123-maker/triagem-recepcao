import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import TriagemForm from './components/TriagemForm'
import Resultado from './components/Resultado'
import Dashboard from './components/Dashboard'
import ClienteList from './components/ClienteList'

export default function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<TriagemForm />} />
          <Route path="/resultado" element={<Resultado />} />
          <Route path="/clientes" element={<ClienteList />} />
          <Route path="/dashboard" element={<Dashboard />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}
