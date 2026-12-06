package br.com.serenity.api.config;

import java.util.Arrays;
import java.util.List;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Configurações lidas do application.properties / variáveis de ambiente. */
@ConfigurationProperties(prefix = "app")
public record AppProperties(Admin admin, Jwt jwt, Cors cors) {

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
}
