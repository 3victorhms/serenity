package br.com.serenity.api.convidado;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import br.com.serenity.api.evento.Evento;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "convidado")
public class Convidado {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "evento_id", nullable = false)
    private Evento evento;

    @Column(nullable = false, length = 150)
    private String nome;

    @Column(length = 300)
    private String observacao;

    /** Preenchido quando o segurança marca que a pessoa chegou. */
    @Column(name = "chegada_em")
    private Instant chegadaEm;

    @Column(name = "adicionado_na_entrada", nullable = false)
    private boolean adicionadoNaEntrada;

    @Column(name = "criado_em", nullable = false, updatable = false)
    private Instant criadoEm = Instant.now().truncatedTo(ChronoUnit.MICROS);

    protected Convidado() {
    }

    public Convidado(Evento evento, String nome, String observacao) {
        this.evento = evento;
        this.nome = nome;
        this.observacao = observacao;
    }

    public Long getId() {
        return id;
    }

    public Evento getEvento() {
        return evento;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getObservacao() {
        return observacao;
    }

    public void setObservacao(String observacao) {
        this.observacao = observacao;
    }

    public Instant getChegadaEm() {
        return chegadaEm;
    }

    public void setChegadaEm(Instant chegadaEm) {
        this.chegadaEm = chegadaEm;
    }

    public boolean isAdicionadoNaEntrada() {
        return adicionadoNaEntrada;
    }

    public void setAdicionadoNaEntrada(boolean adicionadoNaEntrada) {
        this.adicionadoNaEntrada = adicionadoNaEntrada;
    }

    public Instant getCriadoEm() {
        return criadoEm;
    }
}
