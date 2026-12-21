package br.com.serenity.api.auth;

import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.webauthn.api.AuthenticatorAssertionResponse;
import org.springframework.security.web.webauthn.api.PublicKeyCredential;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialCreationOptions;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialRequestOptions;
import org.springframework.security.web.webauthn.api.PublicKeyCredentialUserEntity;
import org.springframework.security.web.webauthn.jackson.WebauthnJacksonModule;
import org.springframework.security.web.webauthn.management.ImmutablePublicKeyCredentialCreationOptionsRequest;
import org.springframework.security.web.webauthn.management.ImmutablePublicKeyCredentialRequestOptionsRequest;
import org.springframework.security.web.webauthn.management.ImmutableRelyingPartyRegistrationRequest;
import org.springframework.security.web.webauthn.management.RelyingPartyAuthenticationRequest;
import org.springframework.security.web.webauthn.management.RelyingPartyPublicKey;
import org.springframework.security.web.webauthn.management.WebAuthnRelyingPartyOperations;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import br.com.serenity.api.auth.AuthController.RespostaLogin;
import br.com.serenity.api.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.json.JsonMapper;

@RestController
public class ChaveAcessoController {
    private static final Logger log = LoggerFactory.getLogger(ChaveAcessoController.class);

    private static final TypeReference<PublicKeyCredential<AuthenticatorAssertionResponse>> ASSINATURA =
            new TypeReference<>() {
            };

    private static final int TAMANHO_MAXIMO_NOME = 60;

    private final JsonMapper json = JsonMapper.builder()
            .addModule(new WebauthnJacksonModule())
            .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
            .build();

    private final WebAuthnRelyingPartyOperations operacoes;
    private final PedidosPendentes pendentes;
    private final TokenService tokens;
    private final LimiteTentativas limite;
    private final AppProperties props;

    public ChaveAcessoController(WebAuthnRelyingPartyOperations operacoes, PedidosPendentes pendentes,
            TokenService tokens, LimiteTentativas limite, AppProperties props) {
        this.operacoes = operacoes;
        this.pendentes = pendentes;
        this.tokens = tokens;
        this.limite = limite;
        this.props = props;
    }

    @PostMapping("/api/chaves/opcoes")
    public ResponseEntity<String> opcoesDeCadastro(Authentication autenticacao) {
        PublicKeyCredentialCreationOptions opcoes = operacoes.createPublicKeyCredentialCreationOptions(
                new ImmutablePublicKeyCredentialCreationOptionsRequest(autenticacao));
        return comPedido(opcoes);
    }

    @PostMapping("/api/chaves")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void cadastrar(@RequestParam String pedido, @RequestBody String corpo, Authentication autenticacao) {
        PublicKeyCredentialCreationOptions opcoes = pendentes.retirar(pedido,
                PublicKeyCredentialCreationOptions.class);
        if (!opcoes.getUser().getName().equals(autenticacao.getName())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O pedido do Face ID expirou. Tente de novo.");
        }

        RelyingPartyPublicKey chave;
        try {
            chave = json.readValue(corpo, RelyingPartyPublicKey.class);
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dados em formato inválido.");
        }
        if (chave.getLabel().isBlank() || chave.getLabel().length() > TAMANHO_MAXIMO_NOME) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nome do aparelho inválido.");
        }

        try {
            operacoes.registerCredential(new ImmutableRelyingPartyRegistrationRequest(opcoes, chave));
        } catch (RuntimeException e) {
            log.warn("Cadastro de chave de acesso recusado: {}", e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Não deu para ativar o Face ID neste aparelho. Tente de novo.");
        }
    }

    @PostMapping("/api/auth/chave/opcoes")
    public ResponseEntity<String> opcoesDeEntrada(HttpServletRequest req) {
        limite.verificar(req);
        PublicKeyCredentialRequestOptions opcoes = operacoes.createCredentialRequestOptions(
                new ImmutablePublicKeyCredentialRequestOptionsRequest(null));
        return comPedido(opcoes);
    }

    @PostMapping("/api/auth/chave")
    public RespostaLogin entrar(@RequestParam String pedido, @RequestBody String corpo, HttpServletRequest req) {
        limite.verificar(req);
        PublicKeyCredentialRequestOptions opcoes = pendentes.retirar(pedido, PublicKeyCredentialRequestOptions.class);
        String emailAdmin = emailAdmin();

        PublicKeyCredentialUserEntity usuario;
        try {
            PublicKeyCredential<AuthenticatorAssertionResponse> credencial = json.readValue(corpo, ASSINATURA);
            usuario = operacoes.authenticate(new RelyingPartyAuthenticationRequest(opcoes, credencial));
        } catch (RuntimeException e) {
            log.warn("Entrada com chave de acesso recusada: {}", e.getMessage());
            usuario = null;
        }

        if (usuario == null || !emailAdmin.equalsIgnoreCase(usuario.getName())) {
            limite.registrarFalha(req);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Não reconhecemos este Face ID. Entre com e-mail e senha.");
        }
        return new RespostaLogin(tokens.tokenAdmin(emailAdmin), "ADMIN", null);
    }

    private String emailAdmin() {
        AppProperties.Admin admin = props.admin();
        if (admin == null || admin.email() == null || admin.email().isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "O login da cerimonialista ainda não foi configurado no servidor.");
        }
        return admin.email().trim();
    }

    private ResponseEntity<String> comPedido(Object opcoes) {
        String corpo = json.writeValueAsString(Map.of("pedido", pendentes.guardar(opcoes), "opcoes", opcoes));
        return ResponseEntity.ok().contentType(MediaType.APPLICATION_JSON).body(corpo);
    }
}
