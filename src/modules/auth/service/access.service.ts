import { PermissionMap, emptyPermissions, fullPermissions } from '../../../shared/access/permissions';
import { AuthContext } from '../../../shared/middleware/auth';
import { IProfileRepository, ProfileEntity } from '../../profiles/repository/interfaces/iProfileRepository';
import { IUserRepository, UserEntity } from '../repository/interfaces/iUserRepository';

export type ResolvedAccess = {
  profile: { id: string; name: string; active: boolean } | null;
  permissions: PermissionMap;
};

/**
 * Regras de acesso efetivo:
 * - is_adm = 1           -> todas as permissões
 * - perfil ativo         -> permissões do perfil
 * - sem perfil / inativo -> nenhuma permissão
 */
export class AccessService {
  constructor(private users: IUserRepository, private profiles: IProfileRepository) {}

  async resolveForUser(user: UserEntity): Promise<ResolvedAccess> {
    let profile: ProfileEntity | null = null;
    if (user.fkPerfil) profile = await this.profiles.findById(user.fkPerfil);

    let permissions: PermissionMap;
    if (user.isAdm) permissions = fullPermissions();
    else if (profile && profile.active) permissions = profile.permissions;
    else permissions = emptyPermissions();

    return {
      profile: profile ? { id: profile.id, name: profile.name, active: profile.active } : null,
      permissions,
    };
  }

  /** Usado pelo middleware de autenticação em toda requisição protegida. */
  resolveContext = async (userId: string): Promise<AuthContext | null> => {
    const user = await this.users.findById(userId);
    if (!user) return null;
    const access = await this.resolveForUser(user);
    return {
      userId: user.id,
      email: user.email,
      isAdm: user.isAdm,
      profileId: access.profile?.id ?? null,
      permissions: access.permissions,
    };
  };
}

export default AccessService;
