import { Navigate, Route, Routes } from 'react-router'
import { lerSessao } from './api.js'
import Entrada from './pages/Entrada.jsx'
import LoginAdmin from './pages/LoginAdmin.jsx'
import Eventos from './pages/Eventos.jsx'
import EventoAdmin from './pages/EventoAdmin.jsx'
import Portaria from './pages/Portaria.jsx'

function SoPara({ perfil, children }) {
  const sessao = lerSessao()
  if (sessao?.perfil !== perfil) {
    return <Navigate to={perfil === 'ADMIN' ? '/admin/entrar' : '/'} replace />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Entrada />} />
      <Route path="/admin/entrar" element={<LoginAdmin />} />
      <Route
        path="/admin"
        element={
          <SoPara perfil="ADMIN">
            <Eventos />
          </SoPara>
        }
      />
      <Route
        path="/admin/eventos/:id"
        element={
          <SoPara perfil="ADMIN">
            <EventoAdmin />
          </SoPara>
        }
      />
      <Route
        path="/portaria"
        element={
          <SoPara perfil="SEGURANCA">
            <Portaria />
          </SoPara>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
