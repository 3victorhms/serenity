package br.com.serenity.api.evento;

import java.time.LocalDateTime;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** O que a API devolve sobre um evento. O código só vai para a cerimonialista. */
public record EventoDto(
        Long id,
        String nome,
        TipoEvento tipo,
        LocalDateTime dataHora,
        String local,
        String observacoes,
        String codigoAcesso,
        long totalConvidados,
        long presentes) {

    public static EventoDto de(Evento e, boolean incluirCodigo, long total, long presentes) {
        return new EventoDto(e.getId(), e.getNome(), e.getTipo(), e.getDataHora(), e.getLocal(),
                e.getObservacoes(), incluirCodigo ? e.getCodigoAcesso() : null, total, presentes);
    }

    public static EventoDto de(Evento e, boolean incluirCodigo) {
        return de(e, incluirCodigo, 0, 0);
    }

    /** O que a cerimonialista envia ao criar ou editar um evento. */
    public record Form(
            @NotBlank(message = "Informe o nome do evento.") @Size(max = 120) String nome,
            @NotNull(message = "Escolha o tipo do evento.") TipoEvento tipo,
            @NotNull(message = "Informe a data e a hora.") LocalDateTime dataHora,
            @Size(max = 200) String local,
            @Size(max = 1000) String observacoes) {
    }
}
