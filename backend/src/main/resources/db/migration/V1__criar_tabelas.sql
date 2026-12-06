CREATE TABLE evento (
    id             BIGSERIAL PRIMARY KEY,
    nome           VARCHAR(120) NOT NULL,
    tipo           VARCHAR(20)  NOT NULL CHECK (tipo IN ('CASAMENTO', 'ANIVERSARIO', 'FORMATURA', 'CORPORATIVO', 'OUTRO')),
    data_hora      TIMESTAMP    NOT NULL,
    local_evento   VARCHAR(200),
    observacoes    VARCHAR(1000),
    codigo_acesso  VARCHAR(8)   NOT NULL UNIQUE,
    criado_em      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE convidado (
    id                     BIGSERIAL PRIMARY KEY,
    evento_id              BIGINT       NOT NULL REFERENCES evento (id) ON DELETE CASCADE,
    nome                   VARCHAR(150) NOT NULL,
    observacao             VARCHAR(300),
    chegada_em             TIMESTAMPTZ,
    adicionado_na_entrada  BOOLEAN      NOT NULL DEFAULT FALSE,
    criado_em              TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_convidado_evento ON convidado (evento_id);
