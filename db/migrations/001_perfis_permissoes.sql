-- =====================================================================
-- 001 - Gestão de acesso: perfis e permissões por módulo
-- Banco: MySQL 8 (assetsiriusdb)
-- Executar UMA vez, com um usuário que tenha permissão de DDL.
-- =====================================================================

-- Garante que os textos com acento sejam gravados corretamente
SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS perfil (
  id_perfil      INT          NOT NULL AUTO_INCREMENT,
  nome           VARCHAR(80)  NOT NULL,
  descricao      VARCHAR(255) NULL,
  ativo          TINYINT(1)   NOT NULL DEFAULT 1,
  criado_em      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  atualizado_em  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id_perfil),
  UNIQUE KEY uk_perfil_nome (nome)
);

-- Uma linha por permissão concedida (módulo + ação).
-- Módulos/ações válidos: ver src/shared/access/permissions.ts
CREATE TABLE IF NOT EXISTS perfil_permissao (
  fk_perfil  INT         NOT NULL,
  modulo     VARCHAR(40) NOT NULL,
  acao       VARCHAR(20) NOT NULL,
  PRIMARY KEY (fk_perfil, modulo, acao),
  CONSTRAINT fk_perfil_permissao_perfil
    FOREIGN KEY (fk_perfil) REFERENCES perfil (id_perfil) ON DELETE CASCADE
);

-- Vínculo do usuário com o perfil (NULL = sem perfil = sem acesso, exceto is_adm)
ALTER TABLE usuario
  ADD COLUMN fk_perfil INT NULL,
  ADD CONSTRAINT fk_usuario_perfil
    FOREIGN KEY (fk_perfil) REFERENCES perfil (id_perfil) ON DELETE SET NULL;

-- ---------------------------------------------------------------------
-- Perfis iniciais (os mesmos da tela Perfis do frontend)
-- ---------------------------------------------------------------------
INSERT INTO perfil (nome, descricao, ativo) VALUES
  ('Administrador',            'Acesso total à plataforma, incluindo gestão de usuários e perfis.', 1),
  ('Analista',                 'Visualização dos dashboards de monitoramento e retenção.',          1),
  ('Gestor de Relacionamento', 'Dashboards e acompanhamento da carteira de cotistas atribuída.',    1),
  ('Auditoria',                'Consulta em modo leitura para fins de conformidade e auditoria.',  0);

INSERT INTO perfil_permissao (fk_perfil, modulo, acao)
SELECT p.id_perfil, x.modulo, x.acao
FROM perfil p
JOIN (
  SELECT 'Administrador' AS nome, 'dashboard1' AS modulo, 'view' AS acao
  UNION ALL SELECT 'Administrador', 'dashboard2', 'view'
  UNION ALL SELECT 'Administrador', 'employees', 'view'
  UNION ALL SELECT 'Administrador', 'employees', 'create'
  UNION ALL SELECT 'Administrador', 'employees', 'edit'
  UNION ALL SELECT 'Administrador', 'employees', 'delete'
  UNION ALL SELECT 'Administrador', 'profiles', 'view'
  UNION ALL SELECT 'Administrador', 'profiles', 'create'
  UNION ALL SELECT 'Administrador', 'profiles', 'edit'
  UNION ALL SELECT 'Administrador', 'profiles', 'delete'
  UNION ALL SELECT 'Analista', 'dashboard1', 'view'
  UNION ALL SELECT 'Analista', 'dashboard2', 'view'
  UNION ALL SELECT 'Gestor de Relacionamento', 'dashboard1', 'view'
  UNION ALL SELECT 'Gestor de Relacionamento', 'dashboard2', 'view'
  UNION ALL SELECT 'Gestor de Relacionamento', 'employees', 'view'
  UNION ALL SELECT 'Auditoria', 'dashboard1', 'view'
  UNION ALL SELECT 'Auditoria', 'dashboard2', 'view'
  UNION ALL SELECT 'Auditoria', 'employees', 'view'
  UNION ALL SELECT 'Auditoria', 'profiles', 'view'
) x ON x.nome = p.nome;

-- Usuários já marcados como administradores recebem o perfil Administrador
UPDATE usuario u
JOIN perfil p ON p.nome = 'Administrador'
SET u.fk_perfil = p.id_perfil
WHERE u.is_adm = 1 AND u.fk_perfil IS NULL;

-- ---------------------------------------------------------------------
-- Primeiro administrador: o cadastro (/api/auth/register) agora exige
-- login com permissão employees:create. Para criar o primeiro admin,
-- cadastre o usuário e promova-o manualmente:
--
--   UPDATE usuario SET is_adm = 1,
--     fk_perfil = (SELECT id_perfil FROM perfil WHERE nome = 'Administrador')
--   WHERE email = 'seu.email@assetsirius.com.br';
-- ---------------------------------------------------------------------
