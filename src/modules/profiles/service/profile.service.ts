import { sanitizePermissions } from '../../../shared/access/permissions';
import { BadRequest, Conflict, NotFound } from '../../../shared/errors/httpError';
import { ProfileRequest, ProfileResponse } from '../dto/profile.dto';
import { IProfileRepository, ProfileEntity, ProfileInput } from '../repository/interfaces/iProfileRepository';

export function toProfileResponse(p: ProfileEntity): ProfileResponse {
  return {
    id: p.id,
    name: p.name,
    description: p.description ?? '',
    users: p.users,
    status: p.active ? 'active' : 'inactive',
    updatedAt: p.updatedAt ? p.updatedAt.toISOString() : null,
    permissions: p.permissions,
  };
}

function parseInput(body: ProfileRequest | undefined): ProfileInput {
  const name = typeof body?.name === 'string' ? body.name.trim() : '';
  if (!name) throw new BadRequest('Profile name is required');
  if (name.length > 80) throw new BadRequest('Profile name must have at most 80 characters');
  const description = typeof body?.description === 'string' ? body.description.trim().slice(0, 255) : null;
  if (body?.status !== undefined && body.status !== 'active' && body.status !== 'inactive') {
    throw new BadRequest('Invalid status');
  }
  return {
    name,
    description: description || null,
    active: body?.status !== 'inactive',
    permissions: sanitizePermissions(body?.permissions),
  };
}

export class ProfileService {
  constructor(private repo: IProfileRepository) {}

  async list(): Promise<ProfileResponse[]> {
    return (await this.repo.list()).map(toProfileResponse);
  }

  async get(id: string): Promise<ProfileResponse> {
    const p = await this.repo.findById(id);
    if (!p) throw new NotFound('Profile not found');
    return toProfileResponse(p);
  }

  async create(body: ProfileRequest): Promise<ProfileResponse> {
    const input = parseInput(body);
    if (await this.repo.findByName(input.name)) throw new Conflict('Profile name already exists');
    return toProfileResponse(await this.repo.create(input));
  }

  async update(id: string, body: ProfileRequest): Promise<ProfileResponse> {
    const input = parseInput(body);
    const sameName = await this.repo.findByName(input.name);
    if (sameName && sameName.id !== id) throw new Conflict('Profile name already exists');
    const updated = await this.repo.update(id, input);
    if (!updated) throw new NotFound('Profile not found');
    return toProfileResponse(updated);
  }

  async delete(id: string): Promise<void> {
    const p = await this.repo.findById(id);
    if (!p) throw new NotFound('Profile not found');
    if (p.users > 0) {
      throw new Conflict(`Profile has ${p.users} linked user(s); reassign them before deleting`);
    }
    await this.repo.delete(id);
  }
}

export default ProfileService;
