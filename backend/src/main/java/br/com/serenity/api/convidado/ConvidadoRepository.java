package br.com.serenity.api.convidado;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ConvidadoRepository extends JpaRepository<Convidado, Long> {

    List<Convidado> findByEventoIdOrderByNomeAsc(Long eventoId);

    Optional<Convidado> findByIdAndEventoId(Long id, Long eventoId);

    long countByEventoId(Long eventoId);

    long countByEventoIdAndChegadaEmIsNotNull(Long eventoId);

    /** Total e presentes de todos os eventos numa consulta só: [eventoId, total, presentes]. */
    @Query("""
            select c.evento.id, count(c), count(c.chegadaEm)
            from Convidado c
            group by c.evento.id
            """)
    List<Object[]> contarPorEvento();
}
