USE portariafacil;
CREATE TABLE IF NOT EXISTS recuperacao_senha (
 id BIGINT AUTO_INCREMENT PRIMARY KEY, usuario_id INT NOT NULL, token_hash CHAR(64) NOT NULL,
 expira_em DATETIME NOT NULL, utilizado BOOLEAN NOT NULL DEFAULT FALSE, criado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 CONSTRAINT fk_recuperacao_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE,
 UNIQUE KEY uk_recuperacao_token (token_hash), INDEX idx_recuperacao_usuario (usuario_id), INDEX idx_recuperacao_expiracao (expira_em)
);
