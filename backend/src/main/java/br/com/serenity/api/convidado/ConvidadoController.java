package br.com.serenity.api.convidado;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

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
import org.springframework.web.server.ResponseStatusException;

import br.com.serenity.api.auth.AcessoEvento;
import br.com.serenity.api.evento.Evento;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/eventos/{eventoId}/convidados")
public class ConvidadoController {

    private static final int MAX_NOME = 150;
    private static final int MAX_OBS = 300;

    private final ConvidadoRepository convidados;
    private final AcessoEvento acesso;

    public ConvidadoController(ConvidadoRepository convidados, AcessoEvento acesso) {
        this.convidados = convidados;
        this.acesso = acesso;
    }

    @GetMapping
    @Transactional(readOnly = true)
    public List<ConvidadoDto> listar(@PathVariable Long eventoId, @AuthenticationPrincipal Jwt jwt) {
        acesso.verificar(jwt, eventoId);
        return convidados.findByEventoIdOrderByNomeAsc(eventoId).stream().map(ConvidadoDto::de).toList();
    }

    /**
     * Adiciona uma pessoa. Quando é o segurança que adiciona (alguém que chegou e não
     * estava na lista), ela já entra como presente e marcada como "adicionada na entrada".
     */
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public ConvidadoDto adicionar(@PathVariable Long eventoId, @Valid @RequestBody ConvidadoDto.Form form,
            @AuthenticationPrincipal Jwt jwt) {
        Evento evento = acesso.verificar(jwt, eventoId);
        Convidado c = new Convidado(evento, form.nome().trim(), vazioParaNulo(form.observacao()));
        if (!AcessoEvento.ehAdmin(jwt)) {
            c.setAdicionadoNaEntrada(true);
            c.setChegadaEm(Instant.now().truncatedTo(ChronoUnit.MICROS));
        }
        return ConvidadoDto.de(convidados.save(c));
    }

    /**
     * Importa uma lista colada. Cada linha é um convidado; o que vier depois de ";"
     * vira observação (ex.: "Maria Souza; mesa 4").
     */
    @PostMapping("/lote")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public List<ConvidadoDto> importar(@PathVariable Long eventoId, @Valid @RequestBody ConvidadoDto.Lote lote,
            @AuthenticationPrincipal Jwt jwt) {
        Evento evento = acesso.verificar(jwt, eventoId);
        List<Convidado> novos = new ArrayList<>();
        for (String linha : lote.linhas()) {
            if (linha == null || linha.isBlank()) {
                continue;
            }
            String[] partes = linha.split(";", 2);
            String nome = cortar(partes[0].trim(), MAX_NOME);
            if (nome.isEmpty()) {
                continue;
            }
            String obs = partes.length > 1 ? vazioParaNulo(cortar(partes[1].trim(), MAX_OBS)) : null;
            novos.add(new Convidado(evento, nome, obs));
        }
        if (novos.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Nenhum nome encontrado na lista.");
        }
        return convidados.saveAll(novos).stream().map(ConvidadoDto::de).toList();
    }

    @PutMapping("/{id}")
    @Transactional
    public ConvidadoDto editar(@PathVariable Long eventoId, @PathVariable Long id,
            @Valid @RequestBody ConvidadoDto.Form form, @AuthenticationPrincipal Jwt jwt) {
        acesso.verificar(jwt, eventoId);
        Convidado c = buscar(eventoId, id);
        c.setNome(form.nome().trim());
        c.setObservacao(vazioParaNulo(form.observacao()));
        return ConvidadoDto.de(c);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void apagar(@PathVariable Long eventoId, @PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
        acesso.verificar(jwt, eventoId);
        convidados.delete(buscar(eventoId, id));
    }

    /** Marca que a pessoa chegou. Se já estava marcada, mantém o horário da primeira vez. */
    @PostMapping("/{id}/presenca")
    @Transactional
    public ConvidadoDto marcarPresenca(@PathVariable Long eventoId, @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        acesso.verificar(jwt, eventoId);
        Convidado c = buscar(eventoId, id);
        if (c.getChegadaEm() == null) {
            c.setChegadaEm(Instant.now().truncatedTo(ChronoUnit.MICROS));
        }
        return ConvidadoDto.de(c);
    }

    /** Desfaz a presença (marcou a pessoa errada). */
    @DeleteMapping("/{id}/presenca")
    @Transactional
    public ConvidadoDto desmarcarPresenca(@PathVariable Long eventoId, @PathVariable Long id,
            @AuthenticationPrincipal Jwt jwt) {
        acesso.verificar(jwt, eventoId);
        Convidado c = buscar(eventoId, id);
        c.setChegadaEm(null);
        return ConvidadoDto.de(c);
    }

    private Convidado buscar(Long eventoId, Long id) {
        return convidados.findByIdAndEventoId(id, eventoId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Convidado não encontrado."));
    }

    private static String vazioParaNulo(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private static String cortar(String s, int max) {
        return s.length() > max ? s.substring(0, max) : s;
    }
}
