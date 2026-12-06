package br.com.serenity.api.evento;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface EventoRepository extends JpaRepository<Evento, Long> {

    Optional<Evento> findByCodigoAcesso(String codigoAcesso);

    boolean existsByCodigoAcesso(String codigoAcesso);
}
