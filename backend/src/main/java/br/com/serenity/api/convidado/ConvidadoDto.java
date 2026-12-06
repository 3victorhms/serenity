package br.com.serenity.api.convidado;

import java.time.Instant;
import java.util.List;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record ConvidadoDto(
        Long id,
        String nome,
        String observacao,
        boolean presente,
        Instant chegadaEm,
        boolean adicionadoNaEntrada) {

    public static ConvidadoDto de(Convidado c) {
        return new ConvidadoDto(c.getId(), c.getNome(), c.getObservacao(), c.getChegadaEm() != null,
                c.getChegadaEm(), c.isAdicionadoNaEntrada());
    }

    public record Form(
            @NotBlank(message = "Informe o nome.") @Size(max = 150, message = "Nome muito longo.") String nome,
            @Size(max = 300, message = "Observação muito longa.") String observacao) {
    }

    /** Lista colada pela cerimonialista: uma linha por convidado. */
    public record Lote(
            @NotEmpty(message = "A lista está vazia.") @Size(max = 2000, message = "Envie no máximo 2000 nomes por vez.") List<String> linhas) {
    }
}
