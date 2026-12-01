import { PermissionMap } from '../../../shared/access/permissions';

export type ProfileRequest = {
  name: string;
  description?: string | null;
  status?: 'active' | 'inactive';
  permissions?: PermissionMap;
};

// Formato alinhado ao tipo Profile do frontend (src/data.ts)
export type ProfileResponse = {
  id: string;
  name: string;
  description: string;
  users: number;
  status: 'active' | 'inactive';
  updatedAt: string | null;
  permissions: PermissionMap;
};
