package br.com.serenity.api.auth;

import java.time.Duration;
import java.time.Instant;

import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;

import br.com.serenity.api.evento.Evento;

@Service
public class TokenService {

    private static final Duration VALIDADE_ADMIN = Duration.ofDays(7);
    private static final Duration VALIDADE_SEGURANCA = Duration.ofHours(20);

    private final JwtEncoder encoder;

    public TokenService(JwtEncoder encoder) {
        this.encoder = encoder;
    }

    public String tokenAdmin(String email) {
        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject(email)
                .issuedAt(agora)
                .expiresAt(agora.plus(VALIDADE_ADMIN))
                .claim("scope", "ADMIN")
                .build();
        return assinar(claims);
    }

    /**
     * Token do segurança: vale só para um evento e só enquanto o código não for trocado
     * (o código vai junto no token e é conferido a cada pedido).
     */
    public String tokenSeguranca(Evento evento) {
        Instant agora = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .subject("seguranca")
                .issuedAt(agora)
                .expiresAt(agora.plus(VALIDADE_SEGURANCA))
                .claim("scope", "SEGURANCA")
                .claim("evento", String.valueOf(evento.getId()))
                .claim("cod", evento.getCodigoAcesso())
                .build();
        return assinar(claims);
    }

    private String assinar(JwtClaimsSet claims) {
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
