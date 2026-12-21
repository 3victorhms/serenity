package br.com.serenity.api.config;

import java.net.URI;
import java.util.Arrays;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(Admin admin, Jwt jwt, Cors cors, Webauthn webauthn) {
    public record Admin(String email, String senha) {
    }

    public record Jwt(String segredo) {
    }

    public record Cors(String origens) {
        public List<String> lista() {
            if (origens == null || origens.isBlank()) {
                return List.of();
            }
            return Arrays.stream(origens.split(","))
                    .map(String::trim)
                    .filter(s -> !s.isEmpty())
                    .map(s -> s.endsWith("/") ? s.substring(0, s.length() - 1) : s)
                    .toList();
        }
    }

    public record Webauthn(String rpId) {
    }

    public List<String> origensSite() {
        return cors == null ? List.of() : cors.lista();
    }

    public String dominioChaveAcesso() {
        if (webauthn != null && webauthn.rpId() != null && !webauthn.rpId().isBlank()) {
            return webauthn.rpId().trim();
        }
        return origensSite().stream()
                .map(origem -> URI.create(origem).getHost())
                .filter(host -> host != null && !host.isBlank())
                .findFirst()
                .orElse("localhost");
    }
}
