#!/usr/bin/env bash
# Testa os fluxos principais da API rodando em $API (padrão http://localhost:8080).
# Uso: ADMIN_EMAIL=... ADMIN_PASSWORD=... ./scripts/teste-api.sh
set -euo pipefail

API="${API:-http://localhost:8080}"
EMAIL="${ADMIN_EMAIL:?defina ADMIN_EMAIL}"
SENHA="${ADMIN_PASSWORD:?defina ADMIN_PASSWORD}"
FALHAS=0

# req METODO CAMINHO [TOKEN] [JSON] -> imprime "STATUS CORPO"
req() {
  local metodo=$1 caminho=$2 token=${3:-} corpo=${4:-}
  local args=(-s -o /tmp/resp.json -w '%{http_code}' -X "$metodo" "$API$caminho" -H 'Content-Type: application/json')
  [[ -n "$token" ]] && args+=(-H "Authorization: Bearer $token")
  [[ -n "$corpo" ]] && args+=(-d "$corpo")
  STATUS=$(curl "${args[@]}")
  CORPO=$(cat /tmp/resp.json 2>/dev/null || true)
}

esperar() {
  local descricao=$1 esperado=$2
  if [[ "$STATUS" == "$esperado" ]]; then
    echo "ok   $descricao ($STATUS)"
  else
    echo "FALHOU $descricao: esperado $esperado, veio $STATUS — $CORPO"
    FALHAS=$((FALHAS + 1))
  fi
}

conferir() {
  local descricao=$1 valor=$2 esperado=$3
  if [[ "$valor" == "$esperado" ]]; then
    echo "ok   $descricao"
  else
    echo "FALHOU $descricao: esperado '$esperado', veio '$valor'"
    FALHAS=$((FALHAS + 1))
  fi
}

req GET /api/health;                                   esperar "health" 200
req GET /api/eventos;                                  esperar "lista sem login é bloqueada" 401
req POST /api/auth/admin "" '{"email":"x@x.com","senha":"errada"}'; esperar "senha errada" 401

req POST /api/auth/admin "" "{\"email\":\"$EMAIL\",\"senha\":\"$SENHA\"}"; esperar "login da cerimonialista" 200
ADMIN=$(jq -r .token <<<"$CORPO")

req POST /api/eventos "$ADMIN" '{"nome":"","tipo":"CASAMENTO","dataHora":"2026-12-12T19:00"}'
esperar "evento sem nome é recusado" 400
conferir "mensagem de validação" "$(jq -r .mensagem <<<"$CORPO")" "Informe o nome do evento."

req POST /api/eventos "$ADMIN" '{"nome":"Casamento Ana e Pedro","tipo":"CASAMENTO","dataHora":"2026-12-12T19:00","local":"Espaço Jardim"}'
esperar "criar evento" 201
EVENTO=$(jq -r .id <<<"$CORPO")
CODIGO=$(jq -r .codigoAcesso <<<"$CORPO")
conferir "código tem 6 caracteres" "${#CODIGO}" "6"

req POST "/api/eventos/$EVENTO/convidados/lote" "$ADMIN" '{"linhas":["Maria Souza; mesa 4","","João Lima","  Carla Dias  "]}'
esperar "importar lista" 201
conferir "3 convidados importados" "$(jq length <<<"$CORPO")" "3"
conferir "observação depois do ;" "$(jq -r '.[0].observacao' <<<"$CORPO")" "mesa 4"
MARIA=$(jq -r '.[0].id' <<<"$CORPO")
JOAO=$(jq -r '.[1].id' <<<"$CORPO")

req POST /api/eventos "$ADMIN" '{"nome":"Aniversário Lia","tipo":"ANIVERSARIO","dataHora":"2026-12-20T20:00"}'
esperar "criar segundo evento" 201
OUTRO=$(jq -r .id <<<"$CORPO")

req GET /api/eventos "$ADMIN"; esperar "listar eventos" 200
conferir "contagem na lista" "$(jq -r ".[] | select(.id==$EVENTO) | .totalConvidados" <<<"$CORPO")" "3"

# --- Segurança ---
req POST /api/auth/codigo "" '{"codigo":"ZZZZZZ"}'; esperar "código errado" 401
CODIGO_MINUSCULO=$(tr '[:upper:]' '[:lower:]' <<<"$CODIGO")
req POST /api/auth/codigo "" "{\"codigo\":\" $CODIGO_MINUSCULO \"}"; esperar "entrar com o código (minúsculo)" 200
SEG=$(jq -r .token <<<"$CORPO")
conferir "resposta traz o evento" "$(jq -r .evento.id <<<"$CORPO")" "$EVENTO"

req GET "/api/eventos/$EVENTO" "$SEG"; esperar "segurança vê o evento" 200
conferir "segurança não vê o código" "$(jq -r .codigoAcesso <<<"$CORPO")" "null"

req GET /api/eventos "$SEG";                           esperar "segurança não lista todos os eventos" 403
req GET "/api/eventos/$OUTRO" "$SEG";                  esperar "segurança não vê outro evento" 403
req GET "/api/eventos/$OUTRO/convidados" "$SEG";       esperar "segurança não vê convidados de outro evento" 403
req GET "/api/eventos/$EVENTO/convidados" "$SEG";      esperar "segurança vê a lista" 200
conferir "lista com 3 nomes" "$(jq length <<<"$CORPO")" "3"

req POST "/api/eventos/$EVENTO/convidados/$MARIA/presenca" "$SEG"; esperar "marcar presença" 200
conferir "ficou presente" "$(jq -r .presente <<<"$CORPO")" "true"
HORA=$(jq -r .chegadaEm <<<"$CORPO")
req POST "/api/eventos/$EVENTO/convidados/$MARIA/presenca" "$SEG"; esperar "marcar de novo não muda o horário" 200
conferir "mesmo horário" "$(jq -r .chegadaEm <<<"$CORPO")" "$HORA"

req POST "/api/eventos/$OUTRO/convidados/$MARIA/presenca" "$ADMIN"; esperar "convidado de outro evento" 404

req POST "/api/eventos/$EVENTO/convidados" "$SEG" '{"nome":"Primo do noivo","observacao":"veio com a Maria"}'
esperar "segurança adiciona na entrada" 201
conferir "já entra presente" "$(jq -r .presente <<<"$CORPO")" "true"
conferir "marcado como adicionado na entrada" "$(jq -r .adicionadoNaEntrada <<<"$CORPO")" "true"

req DELETE "/api/eventos/$EVENTO/convidados/$JOAO" "$SEG";        esperar "segurança não apaga convidado" 403
req PUT "/api/eventos/$EVENTO" "$SEG" '{"nome":"x","tipo":"OUTRO","dataHora":"2026-12-12T19:00"}'; esperar "segurança não edita evento" 403
req POST "/api/eventos/$EVENTO/convidados/lote" "$SEG" '{"linhas":["x"]}'; esperar "segurança não importa lista" 403

req DELETE "/api/eventos/$EVENTO/convidados/$MARIA/presenca" "$SEG"; esperar "desfazer presença" 200
conferir "voltou a faltar" "$(jq -r .presente <<<"$CORPO")" "false"

req GET "/api/eventos/$EVENTO" "$ADMIN"; esperar "resumo do evento" 200
conferir "total 4" "$(jq -r .totalConvidados <<<"$CORPO")" "4"
conferir "1 presente" "$(jq -r .presentes <<<"$CORPO")" "1"

# --- Cerimonialista edita e troca o código ---
req PUT "/api/eventos/$EVENTO/convidados/$JOAO" "$ADMIN" '{"nome":"João Lima Filho","observacao":"mesa 2"}'; esperar "editar convidado" 200
conferir "nome editado" "$(jq -r .nome <<<"$CORPO")" "João Lima Filho"
req DELETE "/api/eventos/$EVENTO/convidados/$JOAO" "$ADMIN"; esperar "apagar convidado" 204

req POST "/api/eventos/$EVENTO/codigo" "$ADMIN"; esperar "gerar novo código" 200
conferir "código mudou" "$([[ $(jq -r .codigoAcesso <<<"$CORPO") != "$CODIGO" ]] && echo sim)" "sim"
req GET "/api/eventos/$EVENTO/convidados" "$SEG"; esperar "token com código antigo deixa de valer" 401

req GET "/api/eventos/$EVENTO" "" ; esperar "sem token" 401
req GET "/api/eventos/abc" "$ADMIN"; esperar "id inválido" 400

req DELETE "/api/eventos/$OUTRO" "$ADMIN"; esperar "apagar evento" 204
req DELETE "/api/eventos/$EVENTO" "$ADMIN"; esperar "apagar evento com convidados" 204
req GET "/api/eventos/$EVENTO" "$ADMIN"; esperar "evento apagado some" 404

echo
if [[ $FALHAS -gt 0 ]]; then
  echo "$FALHAS teste(s) falharam."
  exit 1
fi
echo "Todos os testes passaram."
