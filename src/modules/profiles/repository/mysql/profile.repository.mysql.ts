import { PoolConnection } from 'mysql2/promise';
import pool from '../../../../db';
import { fromPairs, toPairs } from '../../../../shared/access/permissions';
import { IProfileRepository, ProfileEntity, ProfileInput } from '../interfaces/iProfileRepository';

const SELECT_PROFILES = `
  SELECT
    p.id_perfil AS id,
    p.nome AS name,
    p.descricao AS description,
    p.ativo AS active,
    p.atualizado_em AS updatedAt,
    (SELECT COUNT(*) FROM usuario u WHERE u.fk_perfil = p.id_perfil) AS users
  FROM perfil p`;

export class ProfileRepositoryMySQL implements IProfileRepository {
  private async loadPermissions(ids: string[]) {
    const byProfile = new Map<string, Array<{ module: string; action: string }>>();
    if (!ids.length) return byProfile;
    const placeholders = ids.map(() => '?').join(',');
    const [rows]: any = await pool.execute(
      `SELECT fk_perfil AS profileId, modulo AS module, acao AS action
         FROM perfil_permissao WHERE fk_perfil IN (${placeholders})`,
      ids,
    );
    for (const r of rows as any[]) {
      const key = String(r.profileId);
      if (!byProfile.has(key)) byProfile.set(key, []);
      byProfile.get(key)!.push({ module: r.module, action: r.action });
    }
    return byProfile;
  }

  private async hydrate(rows: any[]): Promise<ProfileEntity[]> {
    const ids = rows.map((r) => String(r.id));
    const perms = await this.loadPermissions(ids);
    return rows.map((r) => ({
      id: String(r.id),
      name: r.name,
      description: r.description ?? null,
      active: Boolean(r.active),
      users: Number(r.users ?? 0),
      updatedAt: r.updatedAt ? new Date(r.updatedAt) : undefined,
      permissions: fromPairs(perms.get(String(r.id)) ?? []),
    }));
  }

  private async writePermissions(conn: PoolConnection, id: string, input: ProfileInput) {
    await conn.execute('DELETE FROM perfil_permissao WHERE fk_perfil = ?', [id]);
    for (const { module, action } of toPairs(input.permissions)) {
      await conn.execute(
        'INSERT INTO perfil_permissao (fk_perfil, modulo, acao) VALUES (?, ?, ?)',
        [id, module, action],
      );
    }
  }

  async list(): Promise<ProfileEntity[]> {
    const [rows]: any = await pool.query(`${SELECT_PROFILES} ORDER BY p.nome`);
    return this.hydrate(rows);
  }

  async findById(id: string): Promise<ProfileEntity | null> {
    const [rows]: any = await pool.execute(`${SELECT_PROFILES} WHERE p.id_perfil = ? LIMIT 1`, [id]);
    const [out] = await this.hydrate(rows);
    return out ?? null;
  }

  async findByName(name: string): Promise<ProfileEntity | null> {
    const [rows]: any = await pool.execute(`${SELECT_PROFILES} WHERE p.nome = ? LIMIT 1`, [name]);
    const [out] = await this.hydrate(rows);
    return out ?? null;
  }

  async create(input: ProfileInput): Promise<ProfileEntity> {
    const conn = await pool.getConnection();
    let id: string;
    try {
      await conn.beginTransaction();
      const [result]: any = await conn.execute(
        'INSERT INTO perfil (nome, descricao, ativo) VALUES (?, ?, ?)',
        [input.name, input.description, input.active],
      );
      id = String(result.insertId);
      await this.writePermissions(conn, id, input);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    return (await this.findById(id))!;
  }

  async update(id: string, input: ProfileInput): Promise<ProfileEntity | null> {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [result]: any = await conn.execute(
        'UPDATE perfil SET nome = ?, descricao = ?, ativo = ? WHERE id_perfil = ?',
        [input.name, input.description, input.active, id],
      );
      if (!result.affectedRows) {
        await conn.rollback();
        return null;
      }
      await this.writePermissions(conn, id, input);
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
    return this.findById(id);
  }

  async delete(id: string): Promise<boolean> {
    // perfil_permissao cai em cascata; usuario.fk_perfil vira NULL
    const [result]: any = await pool.execute('DELETE FROM perfil WHERE id_perfil = ?', [id]);
    return Boolean(result.affectedRows);
  }
}
