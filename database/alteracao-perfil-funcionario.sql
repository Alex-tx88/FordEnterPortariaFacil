-- Executar no banco portariafacil para habilitar Portaria e preservar registros legados.
USE portariafacil;

ALTER TABLE usuarios
MODIFY COLUMN perfil ENUM('PortariaSindico', 'Morador', 'Portaria', 'Funcionario') NOT NULL;
