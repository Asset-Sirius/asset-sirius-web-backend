export type UserEntity = {
  id: string; // maps to id_usuario
  fkGerente?: string | null;
  fkGestorFundo?: string | null;
  fkPerfil?: string | null; // maps to fk_perfil
  email: string;
  passwordHash: string; // hashed senha
  isAdm: boolean;
  createdAt?: Date;
};

export type UserAccessUpdate = {
  fkPerfil: string | null;
  isAdm: boolean;
};

export interface IUserRepository {
  create(user: Omit<UserEntity, 'id' | 'createdAt'>): Promise<UserEntity>;
  findByEmail(email: string): Promise<UserEntity | null>;
  findById(id: string): Promise<UserEntity | null>;
  list(): Promise<UserEntity[]>;
  updateAccess(id: string, access: UserAccessUpdate): Promise<UserEntity | null>;
  delete(id: string): Promise<boolean>;
}
