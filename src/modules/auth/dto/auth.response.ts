import { PermissionMap } from '../../../shared/access/permissions';

export type UserResponse = {
  id: string;
  email: string;
  isAdm: boolean;
  fkGerente?: string | null;
  fkGestorFundo?: string | null;
  profile: { id: string; name: string; active: boolean } | null;
  permissions: PermissionMap;
};

export type AuthResponse = {
  accessToken: string;
  tokenType: 'Bearer';
  expiresIn: number; // segundos
  user: UserResponse;
};
