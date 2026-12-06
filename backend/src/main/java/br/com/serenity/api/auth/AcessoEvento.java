package br.com.serenity.api.auth;

import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import br.com.serenity.api.evento.Evento;
import br.com.serenity.api.evento.EventoRepository;

/** Confere se quem fez o pedido pode mexer neste evento. */
@Component
public class AcessoEvento {

    private final EventoRepository eventos;

    public AcessoEvento(EventoRepository eventos) {
        this.eventos = eventos;
    }

    public static boolean ehAdmin(Jwt jwt) {
        return "ADMIN".equals(jwt.getClaimAsString("scope"));
    }

    public Evento verificar(Jwt jwt, Long eventoId) {
        if (ehAdmin(jwt)) {
            return eventos.findById(eventoId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Evento não encontrado."));
        }

        // Segurança: só o evento do código que ele digitou
        if (!String.valueOf(eventoId).equals(jwt.getClaimAsString("evento"))) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Você não tem acesso a este evento.");
        }
        Evento evento = eventos.findById(eventoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "Este evento foi apagado."));
        if (!evento.getCodigoAcesso().equals(jwt.getClaimAsString("cod"))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "O código deste evento foi trocado. Peça o novo código à cerimonialista.");
        }
        return evento;
    }
}
