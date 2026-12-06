import { hora } from '../util.js'

/**
 * Lista de convidados. Na portaria, cada linha tem o botão "Chegou";
 * tocar no nome abre os detalhes (aoTocar).
 */
export default function ListaConvidados({ convidados, aoTocar, aoMarcar }) {
  return (
    <ul className="divide-y divide-linha overflow-hidden rounded-2xl bg-cartao">
      {convidados.map((c) => (
        <li key={c.id} className="flex items-center gap-3 pr-3">
          <button
            onClick={() => aoTocar(c)}
            className="min-h-14 min-w-0 flex-1 py-2.5 pl-4 text-left active:bg-linha/50"
          >
            <span className={`block truncate ${c.presente ? 'text-tinta-2' : 'font-medium text-tinta'}`}>
              {c.nome}
            </span>
            {(c.observacao || c.adicionadoNaEntrada) && (
              <span className="block truncate text-[14px] text-tinta-2">
                {[c.adicionadoNaEntrada && 'Adicionado na entrada', c.observacao].filter(Boolean).join('. ')}
              </span>
            )}
          </button>

          {c.presente ? (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-ok-suave px-2.5 py-1 text-[14px] font-medium text-ok">
              <svg aria-hidden="true" viewBox="0 0 16 16" className="size-3.5">
                <path fill="currentColor" d="M6.2 11.6 2.9 8.3l1.1-1.1 2.2 2.2 5.8-5.8 1.1 1.1z" />
              </svg>
              <span className="tabular-nums">{hora(c.chegadaEm)}</span>
              <span className="sr-only">chegou</span>
            </span>
          ) : aoMarcar ? (
            <button
              onClick={() => aoMarcar(c)}
              className="min-h-10 shrink-0 rounded-full bg-destaque-suave px-4 text-[15px] font-semibold text-destaque active:opacity-60"
              aria-label={`Marcar que ${c.nome} chegou`}
            >
              Chegou
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  )
}
