import { IProfileRepository, ProfileEntity, ProfileInput } from '../interfaces/iProfileRepository';

export class ProfileRepositoryInMemory implements IProfileRepository {
  private store = new Map<string, ProfileEntity>();
  private seq = 0;

  async list(): Promise<ProfileEntity[]> {
    return [...this.store.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  async findById(id: string): Promise<ProfileEntity | null> {
    return this.store.get(id) ?? null;
  }

  async findByName(name: string): Promise<ProfileEntity | null> {
    for (const p of this.store.values()) if (p.name === name) return p;
    return null;
  }

  async create(input: ProfileInput): Promise<ProfileEntity> {
    const id = String(++this.seq);
    const entity: ProfileEntity = { id, users: 0, updatedAt: new Date(), ...input };
    this.store.set(id, entity);
    return entity;
  }

  async update(id: string, input: ProfileInput): Promise<ProfileEntity | null> {
    const current = this.store.get(id);
    if (!current) return null;
    const updated: ProfileEntity = { ...current, ...input, updatedAt: new Date() };
    this.store.set(id, updated);
    return updated;
  }

  async delete(id: string): Promise<boolean> {
    return this.store.delete(id);
  }

  // helpers para testes
  seed(profiles: ProfileEntity[]) {
    this.store.clear();
    for (const p of profiles) {
      this.store.set(p.id, p);
      this.seq = Math.max(this.seq, Number(p.id) || 0);
    }
  }
}
