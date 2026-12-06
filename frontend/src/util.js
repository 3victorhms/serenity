export const TIPOS = {
  CASAMENTO: 'Casamento',
  ANIVERSARIO: 'Aniversário',
  FORMATURA: 'Formatura',
  CORPORATIVO: 'Corporativo',
  OUTRO: 'Outro',
}

/** "2026-12-12T19:00:00" -> Date no fuso do aparelho (a API guarda a hora local do evento). */
export function paraData(iso) {
  return new Date(iso)
}

export function diaDoMes(iso) {
  return paraData(iso).getDate()
}

export function mesCurto(iso) {
  return paraData(iso)
    .toLocaleDateString('pt-BR', { month: 'short' })
    .replace('.', '')
}

export function dataPorExtenso(iso) {
  const d = paraData(iso)
  const dia = d.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return `${dia.charAt(0).toUpperCase()}${dia.slice(1)}, às ${hora(iso)}`
}

export function hora(iso) {
  return paraData(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
}

/** Valor para <input type="datetime-local"> */
export function paraCampoData(iso) {
  return iso ? iso.slice(0, 16) : ''
}

/** Tira acentos e deixa minúsculo, para a busca achar "Joao" em "João". */
export function normalizar(texto) {
  return (texto || '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim()
}

export function combinaBusca(nome, busca) {
  const termos = normalizar(busca).split(/\s+/).filter(Boolean)
  if (termos.length === 0) return true
  const alvo = normalizar(nome)
  return termos.every((t) => alvo.includes(t))
}

export function ordenarPorNome(lista) {
  return [...lista].sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR', { sensitivity: 'base' }))
}

export const FILTROS = [
  ['todos', 'Todos'],
  ['faltam', 'Faltam'],
  ['chegaram', 'Chegaram'],
]

export function filtrar(convidados, busca, filtro) {
  return ordenarPorNome(
    convidados.filter(
      (c) =>
        (filtro === 'todos' || (filtro === 'chegaram' ? c.presente : !c.presente)) &&
        combinaBusca(`${c.nome} ${c.observacao || ''}`, busca),
    ),
  )
}
