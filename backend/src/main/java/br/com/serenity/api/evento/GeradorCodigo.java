package br.com.serenity.api.evento;

import java.security.SecureRandom;

import org.springframework.stereotype.Component;

/** Gera o código que os seguranças digitam para entrar no evento. */
@Component
public class GeradorCodigo {

    // Sem 0/O, 1/I/L, para não confundir na hora de digitar
    private static final String LETRAS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
    private static final int TAMANHO = 6;

    private final SecureRandom random = new SecureRandom();
    private final EventoRepository eventos;

    public GeradorCodigo(EventoRepository eventos) {
        this.eventos = eventos;
    }

    public String novo() {
        for (int tentativa = 0; tentativa < 20; tentativa++) {
            StringBuilder sb = new StringBuilder(TAMANHO);
            for (int i = 0; i < TAMANHO; i++) {
                sb.append(LETRAS.charAt(random.nextInt(LETRAS.length())));
            }
            String codigo = sb.toString();
            if (!eventos.existsByCodigoAcesso(codigo)) {
                return codigo;
            }
        }
        throw new IllegalStateException("Não foi possível gerar um código único.");
    }
}
