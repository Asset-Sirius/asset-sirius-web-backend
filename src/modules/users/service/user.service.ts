import { BadRequest, Forbidden, NotFound } from '../../../shared/errors/httpError';
import { AuthContext } from '../../../shared/middleware/auth';
import { IUserRepository, UserEntity } from '../../auth/repository/interfaces/iUserRepository';
import { IProfileRepository } from '../../profiles/repository/interfaces/iProfileRepository';

export type UserListItem = {
  id: string;
  email: string;
  isAdm: boolean;
  profile: { id: string; name: string } | null;
};

export type UpdateAccessRequest = {
  profileId?: string | number | null;
  isAdm?: boolean;
};

export class UserService {
  constructor(private users: IUserRepository, private profiles: IProfileRepository) {}

  private async toItems(list: UserEntity[]): Promise<UserListItem[]> {
    const profiles = new Map((await this.profiles.list()).map((p) => [p.id, p]));
    return list.map((u) => {
      const p = u.fkPerfil ? profiles.get(u.fkPerfil) : undefined;
      return { id: u.id, email: u.email, isAdm: u.isAdm, profile: p ? { id: p.id, name: p.name } : null };
    });
  }

  async list(): Promise<UserListItem[]> {
    return this.toItems(await this.users.list());
  }

  /** Perfis disponíveis para atribuição (sem as permissões), para quem gerencia funcionários. */
  async profileOptions(): Promise<Array<{ id: string; name: string; active: boolean }>> {
    return (await this.profiles.list()).map((p) => ({ id: p.id, name: p.name, active: p.active }));
  }

  /**
   * Altera perfil e/ou flag de administrador.
   * - Só administradores podem conceder/remover is_adm.
   * - Ninguém altera o próprio acesso (evita auto-promoção e auto-bloqueio).
   */
  async updateAccess(actor: AuthContext, userId: string, body: UpdateAccessRequest): Promise<UserListItem> {
    if (actor.userId === userId) throw new Forbidden('You cannot change your own access');

    const target = await this.users.findById(userId);
    if (!target) throw new NotFound('User not found');

    let fkPerfil = target.fkPerfil ?? null;
    if (body.profileId !== undefined) {
      if (body.profileId === null || body.profileId === '') {
        fkPerfil = null;
      } else {
        fkPerfil = String(body.profileId);
        if (!(await this.profiles.findById(fkPerfil))) throw new BadRequest('Profile not found');
      }
    }

    let isAdm = target.isAdm;
    if (body.isAdm !== undefined) {
      if (typeof body.isAdm !== 'boolean') throw new BadRequest('isAdm must be boolean');
      if (body.isAdm !== target.isAdm && !actor.isAdm) {
        throw new Forbidden('Only administrators can grant or revoke admin access');
      }
      isAdm = body.isAdm;
    }
    // Um não-admin não pode mexer no acesso de um admin
    if (target.isAdm && !actor.isAdm) throw new Forbidden('Only administrators can change an admin user');

    const updated = await this.users.updateAccess(userId, { fkPerfil, isAdm });
    if (!updated) throw new NotFound('User not found');
    const [item] = await this.toItems([updated]);
    return item;
  }

  async delete(actor: AuthContext, userId: string): Promise<void> {
    if (actor.userId === userId) throw new Forbidden('You cannot delete yourself');
    const target = await this.users.findById(userId);
    if (!target) throw new NotFound('User not found');
    if (target.isAdm && !actor.isAdm) throw new Forbidden('Only administrators can delete an admin user');
    await this.users.delete(userId);
  }
}

export default UserService;
