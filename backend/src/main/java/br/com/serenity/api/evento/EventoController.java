package br.com.serenity.api.evento;

import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import br.com.serenity.api.auth.AcessoEvento;
import br.com.serenity.api.convidado.ConvidadoRepository;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/eventos")
public class EventoController {

    private final EventoRepository eventos;
    private final ConvidadoRepository convidados;
    private final GeradorCodigo gerador;
    private final AcessoEvento acesso;

    public EventoController(EventoRepository eventos, ConvidadoRepository convidados, GeradorCodigo gerador,
            AcessoEvento acesso) {
        this.eventos = eventos;
        this.convidados = convidados;
        this.gerador = gerador;
        this.acesso = acesso;
    }

    /** Lista de eventos da cerimonialista, do mais recente para o mais antigo. */
    @GetMapping
    @Transactional(readOnly = true)
    public List<EventoDto> listar() {
        Map<Long, long[]> contagens = new HashMap<>();
        for (Object[] linha : convidados.contarPorEvento()) {
            contagens.put((Long) linha[0], new long[] { (Long) linha[1], (Long) linha[2] });
        }
        return eventos.findAll().stream()
                .sorted(Comparator.comparing(Evento::getDataHora).reversed())
                .map(e -> {
                    long[] c = contagens.getOrDefault(e.getId(), new long[] { 0, 0 });
                    return EventoDto.de(e, true, c[0], c[1]);
                })
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public EventoDto criar(@Valid @RequestBody EventoDto.Form form) {
        Evento evento = new Evento();
        aplicar(evento, form);
        evento.setCodigoAcesso(gerador.novo());
        return EventoDto.de(eventos.save(evento), true);
    }

    /** Serve para a cerimonialista e para o segurança do evento (sem o código). */
    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public EventoDto buscar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        Evento evento = acesso.verificar(jwt, id);
        return EventoDto.de(evento, AcessoEvento.ehAdmin(jwt),
                convidados.countByEventoId(id),
                convidados.countByEventoIdAndChegadaEmIsNotNull(id));
    }

    @PutMapping("/{id}")
    @Transactional
    public EventoDto editar(@PathVariable Long id, @Valid @RequestBody EventoDto.Form form,
            @AuthenticationPrincipal Jwt jwt) {
        Evento evento = acesso.verificar(jwt, id);
        aplicar(evento, form);
        return EventoDto.de(evento, true,
                convidados.countByEventoId(id),
                convidados.countByEventoIdAndChegadaEmIsNotNull(id));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void apagar(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        eventos.delete(acesso.verificar(jwt, id));
    }

    /** Troca o código. Os seguranças que entraram com o código antigo saem na hora. */
    @PostMapping("/{id}/codigo")
    @Transactional
    public EventoDto novoCodigo(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        Evento evento = acesso.verificar(jwt, id);
        evento.setCodigoAcesso(gerador.novo());
        return EventoDto.de(evento, true,
                convidados.countByEventoId(id),
                convidados.countByEventoIdAndChegadaEmIsNotNull(id));
    }

    private static void aplicar(Evento evento, EventoDto.Form form) {
        evento.setNome(form.nome().trim());
        evento.setTipo(form.tipo());
        evento.setDataHora(form.dataHora());
        evento.setLocal(vazioParaNulo(form.local()));
        evento.setObservacoes(vazioParaNulo(form.observacoes()));
    }

    static String vazioParaNulo(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }
}
