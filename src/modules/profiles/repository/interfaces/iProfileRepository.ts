import { PermissionMap } from '../../../../shared/access/permissions';

export type ProfileEntity = {
  id: string; // id_perfil
  name: string;
  description: string | null;
  active: boolean;
  permissions: PermissionMap;
  users: number; // quantidade de usuários vinculados
  updatedAt?: Date;
};

export type ProfileInput = {
  name: string;
  description: string | null;
  active: boolean;
  permissions: PermissionMap;
};

export interface IProfileRepository {
  list(): Promise<ProfileEntity[]>;
  findById(id: string): Promise<ProfileEntity | null>;
  findByName(name: string): Promise<ProfileEntity | null>;
  create(input: ProfileInput): Promise<ProfileEntity>;
  update(id: string, input: ProfileInput): Promise<ProfileEntity | null>;
  delete(id: string): Promise<boolean>;
}
