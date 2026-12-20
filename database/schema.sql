
CREATE TABLE IF NOT EXISTS unidades (
    id INT AUTO_INCREMENT PRIMARY KEY,
    identificacao VARCHAR(30) NOT NULL UNIQUE,
    bloco VARCHAR(50) NULL,
    ativa BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unidade_id INT NULL,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    telefone VARCHAR(20) NULL,
    senha_hash VARCHAR(255) NOT NULL,
    perfil ENUM('PortariaSindico', 'Morador', 'Portaria', 'Funcionario') NOT NULL,
    politica_privacidade_versao VARCHAR(20) NULL,
    politica_privacidade_aceita_em DATETIME NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_usuarios_unidades
        FOREIGN KEY (unidade_id)
        REFERENCES unidades(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_usuarios_unidade (unidade_id),
    INDEX idx_usuarios_perfil (perfil)
);


CREATE TABLE IF NOT EXISTS avisos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    titulo VARCHAR(150) NOT NULL,
    mensagem TEXT NOT NULL,
    usuario_id INT NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    publicado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    atualizado_em DATETIME NULL,

    CONSTRAINT fk_avisos_usuarios
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE RESTRICT
        ON UPDATE CASCADE,

    INDEX idx_avisos_ativo_data (ativo, publicado_em)
);


CREATE TABLE IF NOT EXISTS espacos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL UNIQUE,
    descricao TEXT NULL,
    capacidade INT NOT NULL,
    requer_aprovacao BOOLEAN NOT NULL DEFAULT FALSE,
    limite_reservas_mes INT NOT NULL DEFAULT 1,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_espacos_capacidade
        CHECK (capacidade > 0),

    CONSTRAINT chk_espacos_limite
        CHECK (limite_reservas_mes > 0)
);


CREATE TABLE IF NOT EXISTS encomendas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unidade_id INT NOT NULL,
    destinatario_id INT NOT NULL,
    cadastrado_por INT NOT NULL,
    transportadora VARCHAR(100) NOT NULL,
    tipo VARCHAR(50) NOT NULL,
    codigo_rastreio VARCHAR(100) NULL,
    observacao TEXT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    pin_encriptado VARCHAR(500) NULL,
    tentativas_pin INT NOT NULL DEFAULT 0,
    bloqueado_ate DATETIME NULL,
    status ENUM('Aguardando', 'Retirada') NOT NULL DEFAULT 'Aguardando',
    recebida_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    retirada_em DATETIME NULL,
    retirado_por_nome VARCHAR(120) NULL,
    retirado_por_vinculo VARCHAR(80) NULL,
    retirada_sem_pin BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_encomendas_unidade
        FOREIGN KEY (unidade_id) REFERENCES unidades(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_encomendas_destinatario
        FOREIGN KEY (destinatario_id) REFERENCES usuarios(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_encomendas_cadastrado_por
        FOREIGN KEY (cadastrado_por) REFERENCES usuarios(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    INDEX idx_encomendas_unidade_status (unidade_id, status),
    INDEX idx_encomendas_recebida (recebida_em)
);


CREATE TABLE IF NOT EXISTS visitantes (
    id INT AUTO_INCREMENT PRIMARY KEY,
    unidade_id INT NOT NULL,
    cadastrado_por INT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    documento VARCHAR(30) NULL,
    tipo ENUM('Visitante', 'Prestador') NOT NULL,
    observacao TEXT NULL,
    status ENUM('Aguardando', 'Dentro', 'Finalizado', 'Cancelado')
        NOT NULL DEFAULT 'Aguardando',
    entrada_em DATETIME NULL,
    saida_em DATETIME NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_visitantes_unidade
        FOREIGN KEY (unidade_id) REFERENCES unidades(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_visitantes_usuario
        FOREIGN KEY (cadastrado_por) REFERENCES usuarios(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    INDEX idx_visitantes_unidade_status (unidade_id, status),
    INDEX idx_visitantes_data (criado_em)
);


CREATE TABLE IF NOT EXISTS reservas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    espaco_id INT NOT NULL,
    unidade_id INT NOT NULL,
    usuario_id INT NOT NULL,
    data_reserva DATE NOT NULL,
    turno ENUM('Manha', 'Tarde', 'Noite') NOT NULL,
    quantidade_convidados INT NOT NULL DEFAULT 0,
    status ENUM(
        'PendenteAprovacao',
        'Confirmada',
        'Cancelada',
        'Rejeitada'
    ) NOT NULL DEFAULT 'Confirmada',
    regras_aceitas BOOLEAN NOT NULL DEFAULT FALSE,
    regras_aceitas_em DATETIME NULL,
    aprovado_por INT NULL,
    aprovado_em DATETIME NULL,
    observacao TEXT NULL,
    criada_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- 1 ocupa o horário; NULL libera o horário após cancelamento/rejeição.
    slot_ativo TINYINT NULL DEFAULT 1,

    CONSTRAINT fk_reservas_espaco
        FOREIGN KEY (espaco_id) REFERENCES espacos(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_reservas_unidade
        FOREIGN KEY (unidade_id) REFERENCES unidades(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_reservas_usuario
        FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT fk_reservas_aprovador
        FOREIGN KEY (aprovado_por) REFERENCES usuarios(id)
        ON DELETE RESTRICT ON UPDATE CASCADE,

    CONSTRAINT chk_reservas_convidados
        CHECK (quantidade_convidados >= 0),

    CONSTRAINT chk_reservas_regras
        CHECK (regras_aceitas = TRUE),

    CONSTRAINT chk_reservas_slot
        CHECK (
            (status IN ('Confirmada', 'PendenteAprovacao') AND slot_ativo = 1)
            OR
            (status IN ('Cancelada', 'Rejeitada') AND slot_ativo IS NULL)
        ),

    UNIQUE KEY uk_reservas_horario (
        espaco_id,
        data_reserva,
        turno,
        slot_ativo
    ),

    INDEX idx_reservas_unidade_data (unidade_id, data_reserva),
    INDEX idx_reservas_status (status)
);


CREATE TABLE IF NOT EXISTS reserva_convidados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    reserva_id INT NOT NULL,
    nome VARCHAR(120) NOT NULL,

    CONSTRAINT fk_reserva_convidados_reserva
        FOREIGN KEY (reserva_id) REFERENCES reservas(id)
        ON DELETE CASCADE ON UPDATE CASCADE,

    INDEX idx_reserva_convidados (reserva_id)
);

CREATE TABLE IF NOT EXISTS auditoria (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NULL,
    acao VARCHAR(60) NOT NULL,
    modulo VARCHAR(60) NOT NULL,
    registro_id INT NULL,
    descricao VARCHAR(1000) NULL,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_auditoria_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON DELETE SET NULL
        ON UPDATE CASCADE,

    INDEX idx_auditoria_usuario (usuario_id),
    INDEX idx_auditoria_modulo (modulo),
    INDEX idx_auditoria_acao (acao),
    INDEX idx_auditoria_data (criado_em)
);



-- Tokens temporários para recuperação de senha
CREATE TABLE IF NOT EXISTS recuperacao_senha (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expira_em DATETIME NOT NULL,
    utilizado BOOLEAN NOT NULL DEFAULT FALSE,
    criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_recuperacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
    UNIQUE KEY uk_recuperacao_token (token_hash),
    INDEX idx_recuperacao_usuario (usuario_id),
    INDEX idx_recuperacao_expiracao (expira_em)
);
