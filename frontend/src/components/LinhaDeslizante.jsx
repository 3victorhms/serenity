import { useEffect, useRef } from 'react'

const LARGURA_ACAO = 84
const LIMIAR_DIRECAO = 8
const FRACAO_COMPLETA = 0.55
const DURACAO = 220

const CORES = {
  ok: 'bg-ok text-fundo',
  perigo: 'bg-perigo text-fundo',
  neutro: 'bg-tinta-2 text-fundo',
  destaque: 'bg-destaque text-sobre-destaque',
}

let aberta = null

export default function LinhaDeslizante({ esquerda = [], direita = [], children, className = '' }) {
  const linha = useRef(null)
  const conteudo = useRef(null)
  const fundoEsquerda = useRef(null)
  const fundoDireita = useRef(null)
  const gesto = useRef({ x: 0, ativo: false })
  const controle = useRef({})

  function larguraLinha() {
    return linha.current?.offsetWidth || 320
  }

  function mover(x, animar) {
    gesto.current.x = x
    const transicao = animar ? `transform ${DURACAO}ms cubic-bezier(0.25, 1, 0.5, 1)` : 'none'
    const completa = Math.abs(x) > larguraLinha() * FRACAO_COMPLETA
    if (conteudo.current) {
      conteudo.current.style.transition = transicao
      conteudo.current.style.transform = x ? `translateX(${x}px)` : ''
    }
    for (const [fundo, lado] of [
      [fundoEsquerda.current, 1],
      [fundoDireita.current, -1],
    ]) {
      if (!fundo) continue
      const largura = Math.max(0, x * lado)
      fundo.style.transition = animar ? `width ${DURACAO}ms cubic-bezier(0.25, 1, 0.5, 1)` : 'none'
      fundo.style.width = `${largura}px`
      fundo.dataset.completa = completa && largura > 0 ? 'sim' : 'nao'
    }
  }

  function fechar() {
    mover(0, true)
    if (aberta === controle.current) aberta = null
  }
  controle.current.fechar = fechar

  function fecharOutra() {
    if (aberta && aberta !== controle.current) aberta.fechar()
  }

  function abrir(x) {
    fecharOutra()
    aberta = controle.current
    mover(x, true)
  }

  function executar(acao, lado) {
    mover(lado * larguraLinha(), true)
    if (aberta === controle.current) aberta = null
    setTimeout(() => {
      acao.aoAgir()
      mover(0, false)
    }, DURACAO)
  }

  useEffect(() => {
    const eu = controle.current
    function tocouFora(e) {
      if (aberta === eu && linha.current && !linha.current.contains(e.target)) eu.fechar()
    }
    document.addEventListener('pointerdown', tocouFora)
    return () => {
      document.removeEventListener('pointerdown', tocouFora)
      if (aberta === eu) aberta = null
    }
  }, [])

  function inicio(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    gesto.current = {
      ...gesto.current,
      ativo: true,
      decidido: false,
      horizontal: false,
      arrastou: false,
      inicioX: e.clientX,
      inicioY: e.clientY,
      base: gesto.current.x,
    }
  }

  function movimento(e) {
    const g = gesto.current
    if (!g.ativo) return
    const dx = e.clientX - g.inicioX
    const dy = e.clientY - g.inicioY
    if (!g.decidido) {
      if (Math.abs(dx) < LIMIAR_DIRECAO && Math.abs(dy) < LIMIAR_DIRECAO) return
      g.decidido = true
      g.horizontal = Math.abs(dx) > Math.abs(dy) * 1.2
      if (!g.horizontal) {
        g.ativo = false
        return
      }
      g.arrastou = true
      conteudo.current?.setPointerCapture?.(e.pointerId)
      fecharOutra()
    }
    let x = g.base + dx
    if (!esquerda.length) x = Math.min(x, 0)
    if (!direita.length) x = Math.max(x, 0)
    const limite = larguraLinha()
    mover(Math.max(-limite, Math.min(limite, x)), false)
  }

  function fim() {
    const g = gesto.current
    if (!g.ativo) return
    g.ativo = false
    if (!g.horizontal) return
    const x = g.x
    const completa = larguraLinha() * FRACAO_COMPLETA
    const abertoEsquerda = esquerda.length * LARGURA_ACAO
    const abertoDireita = direita.length * LARGURA_ACAO
    if (x > completa && esquerda.length) executar(esquerda[0], 1)
    else if (x < -completa && direita.length) executar(direita[0], -1)
    else if (x > abertoEsquerda / 2 && esquerda.length) abrir(abertoEsquerda)
    else if (x < -abertoDireita / 2 && direita.length) abrir(-abertoDireita)
    else fechar()
  }

  function clique(e) {
    if (gesto.current.arrastou || gesto.current.x !== 0) {
      e.preventDefault()
      e.stopPropagation()
      gesto.current.arrastou = false
      if (gesto.current.x !== 0) fechar()
    }
  }

  function botoes(acoes, lado) {
    return acoes.map((acao, i) => (
      <button
        key={acao.rotulo}
        type="button"
        tabIndex={-1}
        onClick={() => executar(acao, lado)}
        className={`flex min-w-0 items-center justify-center overflow-hidden px-2 text-[15px] font-semibold whitespace-nowrap transition-[flex-grow] duration-150 ${CORES[acao.cor] || CORES.neutro} ${
          i === 0 ? 'flex-[1_1_0%] group-data-[completa=sim]:flex-[1000_1_0%]' : 'flex-[1_1_0%]'
        }`}
      >
        {acao.rotulo}
      </button>
    ))
  }

  return (
    <li ref={linha} className="relative overflow-hidden">
      {esquerda.length > 0 && (
        <div
          ref={fundoEsquerda}
          aria-hidden="true"
          data-completa="nao"
          className="group absolute inset-y-0 left-0 flex w-0"
        >
          {botoes(esquerda, 1)}
        </div>
      )}
      {direita.length > 0 && (
        <div
          ref={fundoDireita}
          aria-hidden="true"
          data-completa="nao"
          className="group absolute inset-y-0 right-0 flex w-0 flex-row-reverse"
        >
          {botoes(direita, -1)}
        </div>
      )}
      <div
        ref={conteudo}
        onPointerDown={inicio}
        onPointerMove={movimento}
        onPointerUp={fim}
        onPointerCancel={fim}
        onClickCapture={clique}
        style={{ touchAction: 'pan-y' }}
        className={`relative bg-cartao select-none ${className}`}
      >
        {children}
      </div>
    </li>
  )
}
