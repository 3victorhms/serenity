package br.com.serenity.api.config;

import java.util.HashSet;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcOperations;
import org.springframework.security.web.webauthn.api.AuthenticatorSelectionCriteria;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRpEntity;
import org.springframework.security.web.webauthn.api.ResidentKeyRequirement;
import org.springframework.security.web.webauthn.api.UserVerificationRequirement;
import org.springframework.security.web.webauthn.management.JdbcPublicKeyCredentialUserEntityRepository;
import org.springframework.security.web.webauthn.management.JdbcUserCredentialRepository;
import org.springframework.security.web.webauthn.management.PublicKeyCredentialUserEntityRepository;
import org.springframework.security.web.webauthn.management.UserCredentialRepository;
import org.springframework.security.web.webauthn.management.WebAuthnRelyingPartyOperations;
import org.springframework.security.web.webauthn.management.Webauthn4JRelyingPartyOperations;

@Configuration
public class ChaveAcessoConfig {
    @Bean
    PublicKeyCredentialUserEntityRepository usuariosDasChaves(JdbcOperations jdbc) {
        return new JdbcPublicKeyCredentialUserEntityRepository(jdbc);
    }

    @Bean
    UserCredentialRepository chavesDeAcesso(JdbcOperations jdbc) {
        return new JdbcUserCredentialRepository(jdbc);
    }

    @Bean
    WebAuthnRelyingPartyOperations operacoesChaveAcesso(PublicKeyCredentialUserEntityRepository usuarios,
            UserCredentialRepository chaves, AppProperties props) {
        PublicKeyCredentialRpEntity site = PublicKeyCredentialRpEntity.builder()
                .id(props.dominioChaveAcesso())
                .name("Serenity")
                .build();
        Webauthn4JRelyingPartyOperations operacoes = new Webauthn4JRelyingPartyOperations(usuarios, chaves, site,
                new HashSet<>(props.origensSite()));
        operacoes.setCustomizeCreationOptions(opcoes -> opcoes.authenticatorSelection(
                AuthenticatorSelectionCriteria.builder()
                        .residentKey(ResidentKeyRequirement.REQUIRED)
                        .userVerification(UserVerificationRequirement.REQUIRED)
                        .build()));
        operacoes.setCustomizeRequestOptions(opcoes -> opcoes.userVerification(UserVerificationRequirement.REQUIRED));
        return operacoes;
    }
}
