package br.com.serenity.api.auth;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

@Component
public class PedidosPendentes {
    private static final Duration VALIDADE = Duration.ofMinutes(5);
    private static final int MAXIMO = 500;

    private record Pedido(Object opcoes, Instant expiraEm) {
    }

    private final Map<String, Pedido> pedidos = new ConcurrentHashMap<>();
    private final SecureRandom aleatorio = new SecureRandom();

    public String guardar(Object opcoes) {
        Instant agora = Instant.now();
        if (pedidos.size() >= MAXIMO) {
            pedidos.values().removeIf(p -> p.expiraEm().isBefore(agora));
            if (pedidos.size() >= MAXIMO) {
                throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                        "Muitos pedidos ao mesmo tempo. Espere alguns minutos e tente de novo.");
            }
        }
        byte[] bytes = new byte[24];
        aleatorio.nextBytes(bytes);
        String id = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        pedidos.put(id, new Pedido(opcoes, agora.plus(VALIDADE)));
        return id;
    }

    public <T> T retirar(String id, Class<T> tipo) {
        Pedido pedido = id == null ? null : pedidos.remove(id);
        if (pedido == null || pedido.expiraEm().isBefore(Instant.now()) || !tipo.isInstance(pedido.opcoes())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O pedido do Face ID expirou. Tente de novo.");
        }
        return tipo.cast(pedido.opcoes());
    }
}
