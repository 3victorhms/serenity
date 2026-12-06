import { useEffect, useRef, useState } from 'react'

export function useDemora(ativo, ms = 4000) {
  const [demorou, setDemorou] = useState(false)
  useEffect(() => {
    if (!ativo) {
      setDemorou(false)
      return
    }
    const t = setTimeout(() => setDemorou(true), ms)
    return () => clearTimeout(t)
  }, [ativo, ms])
  return demorou
}

export function useAtualizacao(fn, ms) {
  const ref = useRef(fn)
  ref.current = fn
  useEffect(() => {
    let id = null
    const iniciar = () => {
      if (id === null) id = setInterval(() => ref.current(), ms)
    }
    const parar = () => {
      clearInterval(id)
      id = null
    }
    const mudouVisibilidade = () => {
      if (document.hidden) {
        parar()
      } else {
        ref.current()
        iniciar()
      }
    }
    iniciar()
    document.addEventListener('visibilitychange', mudouVisibilidade)
    return () => {
      parar()
      document.removeEventListener('visibilitychange', mudouVisibilidade)
    }
  }, [ms])
}

export function useAviso(duracao = 5000) {
  const [aviso, setAviso] = useState(null)
  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => setAviso(null), duracao)
    return () => clearTimeout(t)
  }, [aviso, duracao])
  return [aviso, setAviso]
}
