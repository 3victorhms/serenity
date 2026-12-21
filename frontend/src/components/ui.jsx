import { useEffect, useId, useRef } from 'react'

export function Botao({ variante = 'principal', carregando, children, className = '', ...props }) {
  const estilos = {
    principal: 'bg-destaque text-sobre-destaque font-semibold',
    suave: 'bg-destaque-suave text-destaque font-semibold',
    texto: 'text-destaque font-medium',
    perigo: 'bg-cartao text-perigo font-medium',
  }
  return (
    <button
      className={`min-h-12 rounded-xl px-4 text-[17px] transition-opacity active:opacity-60 disabled:opacity-40 ${estilos[variante]} ${className}`}
      disabled={carregando || props.disabled}
      {...props}
    >
      {carregando ? <Girando /> : children}
    </button>
  )
}

export function Girando() {
  return (
    <span
      role="status"
      aria-label="Carregando"
      className="inline-block size-5 animate-spin rounded-full border-2 border-current border-r-transparent align-middle"
    />
  )
}

export function Campo({ rotulo, multilinha, className = '', ...props }) {
  const id = useId()
  const classe = `w-full rounded-xl bg-cartao px-4 py-3 text-tinta placeholder:text-tinta-2/70 outline-none ring-1 ring-linha focus:ring-2 focus:ring-destaque ${className}`
  return (
    <label htmlFor={id} className="block">
      <span className="mb-1.5 block px-1 text-[15px] text-tinta-2">{rotulo}</span>
      {multilinha ? (
        <textarea id={id} rows={4} className={`resize-y ${classe}`} {...props} />
      ) : (
        <input id={id} className={classe} {...props} />
      )}
    </label>
  )
}

export function Erro({ children }) {
  if (!children) return null
  return (
    <p role="alert" className="rounded-xl bg-perigo/10 px-4 py-3 text-[15px] text-perigo">
      {children}
    </p>
  )
}

export function Grupo({ titulo, children, className = '' }) {
  return (
    <section className={className}>
      {titulo && <h2 className="mb-1.5 px-4 text-[15px] text-tinta-2">{titulo}</h2>}
      <div className="overflow-hidden rounded-2xl bg-cartao">{children}</div>
    </section>
  )
}

export function Painel({ aberto, aoFechar, titulo, children }) {
  const folha = useRef(null)
  const arraste = useRef(null)

  useEffect(() => {
    if (!aberto) return
    const tecla = (e) => e.key === 'Escape' && aoFechar()
    document.addEventListener('keydown', tecla)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', tecla)
      document.body.style.overflow = overflow
    }
  }, [aberto, aoFechar])

  if (!aberto) return null

  function inicioArraste(e) {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return
    arraste.current = { y: e.clientY, t: performance.now(), dy: 0 }
    e.currentTarget.setPointerCapture?.(e.pointerId)
    folha.current.style.transition = 'none'
  }

  function moverArraste(e) {
    const a = arraste.current
    if (!a) return
    a.dy = Math.max(0, e.clientY - a.y)
    folha.current.style.transform = a.dy ? `translateY(${a.dy}px)` : ''
  }

  function fimArraste() {
    const a = arraste.current
    if (!a) return
    arraste.current = null
    const velocidade = a.dy / Math.max(1, performance.now() - a.t)
    folha.current.style.transition = 'transform 220ms cubic-bezier(0.32, 0.72, 0, 1)'
    if (a.dy > 110 || (a.dy > 30 && velocidade > 0.6)) {
      folha.current.style.transform = 'translateY(100%)'
      setTimeout(aoFechar, 200)
    } else {
      folha.current.style.transform = ''
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center" role="dialog" aria-modal="true" aria-label={titulo}>
      <button aria-label="Fechar" className="anim-aparecer absolute inset-0 bg-black/40" onClick={aoFechar} />
      <div
        ref={folha}
        className="anim-subir pb-seguro relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-fundo px-4 pt-2 sm:rounded-3xl"
      >
        <div
          onPointerDown={inicioArraste}
          onPointerMove={moverArraste}
          onPointerUp={fimArraste}
          onPointerCancel={fimArraste}
          style={{ touchAction: 'none' }}
          className="-mx-4 -mt-2 mb-4 px-4 pt-2"
        >
          <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-linha sm:hidden" />
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-[20px] font-semibold">{titulo}</h2>
            <button onClick={aoFechar} className="min-h-11 px-1 text-[17px] text-destaque">
              Fechar
            </button>
          </div>
        </div>
        {children}
      </div>
    </div>
  )
}

export function Segmentos({ opcoes, valor, aoMudar, rotulo }) {
  return (
    <div role="radiogroup" aria-label={rotulo} className="flex rounded-[10px] bg-linha/70 p-0.5">
      {opcoes.map(([chave, texto]) => (
        <button
          key={chave}
          role="radio"
          aria-checked={valor === chave}
          onClick={() => aoMudar(chave)}
          className={`min-h-9 flex-1 rounded-lg px-2 text-[15px] transition-colors ${
            valor === chave ? 'bg-cartao font-semibold text-tinta shadow-sm' : 'text-tinta-2'
          }`}
        >
          {texto}
        </button>
      ))}
    </div>
  )
}

export function Busca({ valor, aoMudar, placeholder = 'Buscar' }) {
  return (
    <div className="relative">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="pointer-events-none absolute top-1/2 left-3 size-[18px] -translate-y-1/2 text-tinta-2">
        <path fill="currentColor" d="M8.5 3a5.5 5.5 0 0 1 4.38 8.82l3.65 3.65-1.06 1.06-3.65-3.65A5.5 5.5 0 1 1 8.5 3Zm0 1.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z" />
      </svg>
      <input
        type="search"
        value={valor}
        onChange={(e) => aoMudar(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        autoComplete="off"
        autoCorrect="off"
        className="w-full rounded-xl bg-linha/70 py-2.5 pr-3 pl-10 text-tinta outline-none placeholder:text-tinta-2 focus:ring-2 focus:ring-destaque"
      />
    </div>
  )
}

export function Progresso({ feitos, total }) {
  const pct = total > 0 ? Math.round((feitos / total) * 100) : 0
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={feitos}
      aria-label={`${feitos} de ${total} chegaram`}
      className="h-2 overflow-hidden rounded-full bg-linha"
    >
      <div className="h-full rounded-full bg-ok transition-[width] duration-500" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Aviso({ texto, acao, aoAgir }) {
  if (!texto) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center px-4">
      <div role="status" className="anim-aparecer pointer-events-auto flex max-w-md items-center gap-4 rounded-2xl bg-tinta px-4 py-3 text-[15px] text-fundo shadow-lg">
        <span>{texto}</span>
        {acao && (
          <button onClick={aoAgir} className="min-h-9 font-semibold underline underline-offset-2">
            {acao}
          </button>
        )}
      </div>
    </div>
  )
}
