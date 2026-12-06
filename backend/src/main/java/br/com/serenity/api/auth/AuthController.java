package br.com.serenity.api.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import br.com.serenity.api.config.AppProperties;
import br.com.serenity.api.evento.EventoDto;
import br.com.serenity.api.evento.EventoRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record LoginAdmin(@NotBlank String email, @NotBlank String senha) {
    }

    public record LoginCodigo(@NotBlank @Size(max = 20) String codigo) {
    }

    public record RespostaLogin(String token, String perfil, EventoDto evento) {
    }

    private final AppProperties props;
    private final TokenService tokens;
    private final EventoRepository eventos;
    private final LimiteTentativas limite;

    public AuthController(AppProperties props, TokenService tokens, EventoRepository eventos,
            LimiteTentativas limite) {
        this.props = props;
        this.tokens = tokens;
        this.eventos = eventos;
        this.limite = limite;
    }

    /** Login da cerimonialista (e-mail e senha definidos nas variáveis ADMIN_EMAIL e ADMIN_PASSWORD). */
    @PostMapping("/admin")
    public RespostaLogin loginAdmin(@Valid @RequestBody LoginAdmin login, HttpServletRequest req) {
        limite.verificar(req);
        AppProperties.Admin admin = props.admin();
        if (admin == null || isBlank(admin.email()) || isBlank(admin.senha())) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "O login da cerimonialista ainda não foi configurado no servidor.");
        }
        boolean emailOk = admin.email().trim().equalsIgnoreCase(login.email().trim());
        boolean senhaOk = MessageDigest.isEqual(
                admin.senha().getBytes(StandardCharsets.UTF_8),
                login.senha().getBytes(StandardCharsets.UTF_8));
        if (!emailOk || !senhaOk) {
            limite.registrarFalha(req);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "E-mail ou senha incorretos.");
        }
        return new RespostaLogin(tokens.tokenAdmin(admin.email().trim()), "ADMIN", null);
    }

    /** Entrada do segurança com o código do evento. */
    @PostMapping("/codigo")
    public RespostaLogin loginCodigo(@Valid @RequestBody LoginCodigo login, HttpServletRequest req) {
        limite.verificar(req);
        String codigo = login.codigo().trim().toUpperCase(Locale.ROOT);
        return eventos.findByCodigoAcesso(codigo)
                .map(evento -> new RespostaLogin(tokens.tokenSeguranca(evento), "SEGURANCA",
                        EventoDto.de(evento, false)))
                .orElseThrow(() -> {
                    limite.registrarFalha(req);
                    return new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                            "Código não encontrado. Confira as letras e os números.");
                });
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
