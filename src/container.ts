// Composição das dependências (repositórios MySQL + serviços + middleware de autenticação).
import { UserRepositoryMySQL } from './modules/auth/repository/mysql/user.repository.mysql';
import { ProfileRepositoryMySQL } from './modules/profiles/repository/mysql/profile.repository.mysql';
import AuthService from './modules/auth/service/auth.service';
import AccessService from './modules/auth/service/access.service';
import ProfileService from './modules/profiles/service/profile.service';
import UserService from './modules/users/service/user.service';
import { createAuthenticate } from './shared/middleware/auth';

const userRepo = new UserRepositoryMySQL();
const profileRepo = new ProfileRepositoryMySQL();

export const authService = new AuthService(userRepo, profileRepo);
export const accessService = new AccessService(userRepo, profileRepo);
export const profileService = new ProfileService(profileRepo);
export const userService = new UserService(userRepo, profileRepo);

/** Middleware: exige Bearer token válido e popula req.auth com as permissões atuais. */
export const authenticate = createAuthenticate(accessService.resolveContext);
