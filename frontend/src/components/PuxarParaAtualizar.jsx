import { useEffect, useRef, useState } from 'react'

const LIMIAR = 72
const MAXIMO = 110

export default function PuxarParaAtualizar({ aoAtualizar }) {
  const [puxado, setPuxado] = useState(0)
  const [atualizando, setAtualizando] = useState(false)
  const funcao = useRef(aoAtualizar)
  funcao.current = aoAtualizar

  useEffect(() => {
    const raiz = document.documentElement
    const anterior = raiz.style.overscrollBehaviorY
    raiz.style.overscrollBehaviorY = 'none'

    let inicioY = null
    let distancia = 0
    let ocupado = false

    function inicio(e) {
      if (ocupado || e.touches.length !== 1 || window.scrollY > 0) return
      if (e.target.closest?.('[role="dialog"]')) return
      inicioY = e.touches[0].clientY
      distancia = 0
    }

    function movimento(e) {
      if (inicioY === null) return
      const dy = e.touches[0].clientY - inicioY
      if (dy <= 0 || window.scrollY > 0) {
        if (distancia) setPuxado(0)
        distancia = 0
        return
      }
      distancia = Math.min(MAXIMO, dy * 0.5)
      setPuxado(distancia)
    }

    async function fim() {
      if (inicioY === null) return
      inicioY = null
      if (distancia < LIMIAR) {
        setPuxado(0)
        return
      }
      ocupado = true
      setAtualizando(true)
      setPuxado(LIMIAR)
      const minimo = new Promise((r) => setTimeout(r, 500))
      try {
        await funcao.current()
      } catch {
      }
      await minimo
      ocupado = false
      distancia = 0
      setAtualizando(false)
      setPuxado(0)
    }

    window.addEventListener('touchstart', inicio, { passive: true })
    window.addEventListener('touchmove', movimento, { passive: true })
    window.addEventListener('touchend', fim)
    window.addEventListener('touchcancel', fim)
    return () => {
      raiz.style.overscrollBehaviorY = anterior
      window.removeEventListener('touchstart', inicio)
      window.removeEventListener('touchmove', movimento)
      window.removeEventListener('touchend', fim)
      window.removeEventListener('touchcancel', fim)
    }
  }, [])

  if (!puxado && !atualizando) return null

  const progresso = Math.min(1, puxado / LIMIAR)
  return (
    <div
      aria-hidden={!atualizando}
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex justify-center"
      style={{
        transform: `translateY(${puxado - 44}px)`,
        transition: atualizando || !puxado ? 'transform 200ms ease-out' : 'none',
      }}
    >
      <div
        role={atualizando ? 'status' : undefined}
        aria-label={atualizando ? 'Atualizando a lista' : undefined}
        className="mt-[env(safe-area-inset-top)] flex size-10 items-center justify-center rounded-full bg-cartao shadow-md"
        style={{ opacity: atualizando ? 1 : progresso }}
      >
        <svg
          viewBox="0 0 24 24"
          className={`size-5 text-destaque ${atualizando ? 'animate-spin' : ''}`}
          style={atualizando ? undefined : { transform: `rotate(${progresso * 300}deg)` }}
        >
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            d="M20 12a8 8 0 1 1-2.34-5.66"
          />
          <path fill="currentColor" d="M20.5 3.5v5.5H15z" />
        </svg>
      </div>
    </div>
  )
}
