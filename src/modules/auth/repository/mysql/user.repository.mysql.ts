import { IUserRepository, UserAccessUpdate, UserEntity } from '../interfaces/iUserRepository';
import pool from '../../../../db';

const SELECT_USER = `
  SELECT
    id_usuario AS id,
    fk_gerente AS fkGerente,
    fk_gestor_fundo AS fkGestorFundo,
    fk_perfil AS fkPerfil,
    email,
    senha AS passwordHash,
    is_adm AS isAdm
  FROM usuario`;

function mapRow(row: any): UserEntity {
  return {
    id: String(row.id),
    fkGerente: row.fkGerente != null ? String(row.fkGerente) : null,
    fkGestorFundo: row.fkGestorFundo != null ? String(row.fkGestorFundo) : null,
    fkPerfil: row.fkPerfil != null ? String(row.fkPerfil) : null,
    email: row.email,
    passwordHash: row.passwordHash,
    isAdm: Boolean(row.isAdm),
    createdAt: row.createdAt ? new Date(row.createdAt) : undefined,
  };
}

export class UserRepositoryMySQL implements IUserRepository {
  async create(user: Omit<UserEntity, 'id' | 'createdAt'>): Promise<UserEntity> {
    const fkGerente = user.fkGerente ?? null;
    const fkGestorFundo = user.fkGestorFundo ?? null;
    const fkPerfil = user.fkPerfil ?? null;
    const isAdm = user.isAdm ?? false;

    // Log query and parameter summary for diagnostics (don't log password hash value)
    console.log(`[userRepo][create] executing insert - email=${user.email} fkGerente=${fkGerente} fkGestorFundo=${fkGestorFundo} fkPerfil=${fkPerfil} isAdm=${isAdm}`);
    const [result]: any = await pool.execute(
      `INSERT INTO usuario
        (fk_gerente, fk_gestor_fundo, fk_perfil, email, senha, is_adm)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [fkGerente, fkGestorFundo, fkPerfil, user.email, user.passwordHash, isAdm]
    );
    // mysql2 returns an OkPacket with insertId for inserts
    const insertId = result?.insertId;
    const id = insertId ? String(insertId) : '';

    return {
      id,
      fkGerente,
      fkGestorFundo,
      fkPerfil,
      email: user.email,
      passwordHash: user.passwordHash,
      isAdm,
      createdAt: new Date(),
    };
  }

  async findByEmail(email: string): Promise<UserEntity | null> {
    console.log(`[userRepo][findByEmail] executing select - email=${email}`);
    const [rows]: any = await pool.execute(`${SELECT_USER} WHERE email = ? LIMIT 1`, [email]);
    return Array.isArray(rows) && rows[0] ? mapRow(rows[0]) : null;
  }

  async findById(id: string): Promise<UserEntity | null> {
    const [rows]: any = await pool.execute(`${SELECT_USER} WHERE id_usuario = ? LIMIT 1`, [id]);
    return Array.isArray(rows) && rows[0] ? mapRow(rows[0]) : null;
  }

  async list(): Promise<UserEntity[]> {
    const [rows]: any = await pool.query(`${SELECT_USER} ORDER BY email`);
    return (rows as any[]).map(mapRow);
  }

  async updateAccess(id: string, access: UserAccessUpdate): Promise<UserEntity | null> {
    console.log(`[userRepo][updateAccess] id=${id} fkPerfil=${access.fkPerfil} isAdm=${access.isAdm}`);
    const [result]: any = await pool.execute(
      'UPDATE usuario SET fk_perfil = ?, is_adm = ? WHERE id_usuario = ?',
      [access.fkPerfil, access.isAdm, id],
    );
    if (!result.affectedRows) return null;
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    console.log(`[userRepo][delete] id=${id}`);
    const [result]: any = await pool.execute('DELETE FROM usuario WHERE id_usuario = ?', [id]);
    return Boolean(result.affectedRows);
  }
}
