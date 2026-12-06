package br.com.serenity.api.auth;

import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Freia quem tenta adivinhar códigos ou senhas: conta as tentativas que falharam
 * por IP e no total. Fica em memória, o que basta com uma instância só no Render.
 */
@Component
public class LimiteTentativas {

    private static final long JANELA_MS = Duration.ofMinutes(5).toMillis();
    private static final int MAX_POR_IP = 10;
    private static final int MAX_TOTAL = 100;
    private static final String TOTAL = "*";

    private final Map<String, Deque<Long>> falhas = new ConcurrentHashMap<>();

    public void verificar(HttpServletRequest req) {
        long agora = System.currentTimeMillis();
        if (contar(ip(req), agora) >= MAX_POR_IP || contar(TOTAL, agora) >= MAX_TOTAL) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS,
                    "Muitas tentativas erradas. Espere alguns minutos e tente de novo.");
        }
    }

    public void registrarFalha(HttpServletRequest req) {
        long agora = System.currentTimeMillis();
        adicionar(ip(req), agora);
        adicionar(TOTAL, agora);
    }

    private int contar(String chave, long agora) {
        Deque<Long> fila = falhas.get(chave);
        if (fila == null) {
            return 0;
        }
        synchronized (fila) {
            while (!fila.isEmpty() && agora - fila.peekFirst() > JANELA_MS) {
                fila.pollFirst();
            }
            if (fila.isEmpty() && !TOTAL.equals(chave)) {
                falhas.remove(chave, fila);
            }
            return fila.size();
        }
    }

    private void adicionar(String chave, long agora) {
        Deque<Long> fila = falhas.computeIfAbsent(chave, k -> new ArrayDeque<>());
        synchronized (fila) {
            fila.addLast(agora);
        }
    }

    private static String ip(HttpServletRequest req) {
        String encaminhado = req.getHeader("X-Forwarded-For");
        if (encaminhado != null && !encaminhado.isBlank()) {
            return encaminhado.split(",")[0].trim();
        }
        return req.getRemoteAddr();
    }
}
