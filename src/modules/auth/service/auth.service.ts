import { IUserRepository, UserEntity } from '../repository/interfaces/iUserRepository';
import { IProfileRepository } from '../../profiles/repository/interfaces/iProfileRepository';
import { RegisterRequest } from '../dto/register.request';
import { LoginRequest } from '../dto/login.request';
import { AuthResponse, UserResponse } from '../dto/auth.response';
import { AccessService } from './access.service';
import { BadRequest, Conflict, NotFound, Unauthorized } from '../../../shared/errors/httpError';
import * as jwtUtil from '../../../shared/utils/jwt';
import bcrypt from 'bcryptjs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

export class AuthService {
  private access: AccessService;

  constructor(private userRepo: IUserRepository, private profileRepo: IProfileRepository) {
    this.access = new AccessService(userRepo, profileRepo);
  }

  async toUserResponse(user: UserEntity): Promise<UserResponse> {
    const { profile, permissions } = await this.access.resolveForUser(user);
    return {
      id: user.id,
      email: user.email,
      isAdm: user.isAdm,
      fkGerente: user.fkGerente ?? null,
      fkGestorFundo: user.fkGestorFundo ?? null,
      profile,
      permissions,
    };
  }

  /** Cadastro feito por um usuário autenticado (gestão de funcionários). Não devolve token. */
  async register(dto: RegisterRequest): Promise<{ user: UserResponse }> {
    const email = String(dto.email ?? '').trim().toLowerCase();
    if (!EMAIL_RE.test(email)) throw new BadRequest('Invalid email');
    if (typeof dto.password !== 'string' || dto.password.length < MIN_PASSWORD) {
      throw new BadRequest(`Password must have at least ${MIN_PASSWORD} characters`);
    }

    const existing = await this.userRepo.findByEmail(email);
    if (existing) throw new Conflict('Email already registered');

    let fkPerfil: string | null = null;
    if (dto.fkPerfil !== undefined && dto.fkPerfil !== null && dto.fkPerfil !== '') {
      fkPerfil = String(dto.fkPerfil);
      if (!(await this.profileRepo.findById(fkPerfil))) throw new BadRequest('Profile not found');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const created = await this.userRepo.create({
      email,
      passwordHash,
      fkGerente: dto.fkGerente ?? null,
      fkGestorFundo: dto.fkGestorFundo ?? null,
      fkPerfil,
      isAdm: false, // promoção a admin só via PUT /api/users/:id/access por um admin
    });

    return { user: await this.toUserResponse(created) };
  }

  async login(dto: LoginRequest): Promise<AuthResponse> {
    const email = String(dto.email ?? '').trim().toLowerCase();
    const user = await this.userRepo.findByEmail(email);
    if (!user) throw new Unauthorized('Invalid credentials');

    const match = await bcrypt.compare(dto.password, user.passwordHash);
    if (!match) throw new Unauthorized('Invalid credentials');

    return {
      accessToken: jwtUtil.sign({ sub: user.id, email: user.email }),
      tokenType: 'Bearer',
      expiresIn: jwtUtil.expiresInSeconds(),
      user: await this.toUserResponse(user),
    };
  }

  async me(userId: string): Promise<UserResponse> {
    const user = await this.userRepo.findById(userId);
    if (!user) throw new NotFound('User not found');
    return this.toUserResponse(user);
  }
}

export default AuthService;
