// Catálogo de módulos e ações controlados pela gestão de acesso.
// Mantenha em sincronia com MODULES em asset-sirius-web-frontend/src/data.ts.

export const MODULES = {
  dashboard1: ['view'],
  dashboard2: ['view'],
  employees: ['view', 'create', 'edit', 'delete'],
  profiles: ['view', 'create', 'edit', 'delete'],
} as const;

export type ModuleKey = keyof typeof MODULES;
export type Action = 'view' | 'create' | 'edit' | 'delete';

export type PermissionMap = Record<ModuleKey, Partial<Record<Action, boolean>>>;

export const MODULE_KEYS = Object.keys(MODULES) as ModuleKey[];

export function isValidPermission(module: string, action: string): module is ModuleKey {
  return (
    Object.prototype.hasOwnProperty.call(MODULES, module) &&
    (MODULES[module as ModuleKey] as readonly string[]).includes(action)
  );
}

export function emptyPermissions(): PermissionMap {
  return { dashboard1: {}, dashboard2: {}, employees: {}, profiles: {} };
}

export function fullPermissions(): PermissionMap {
  const out = emptyPermissions();
  for (const mod of MODULE_KEYS) {
    for (const action of MODULES[mod]) out[mod][action] = true;
  }
  return out;
}

/** Normaliza um mapa vindo de fora: descarta módulos/ações desconhecidos e valores falsos. */
export function sanitizePermissions(input: unknown): PermissionMap {
  const out = emptyPermissions();
  if (!input || typeof input !== 'object') return out;
  for (const [mod, actions] of Object.entries(input as Record<string, unknown>)) {
    if (!actions || typeof actions !== 'object') continue;
    for (const [action, enabled] of Object.entries(actions as Record<string, unknown>)) {
      if (enabled === true && isValidPermission(mod, action)) {
        out[mod][action as Action] = true;
      }
    }
  }
  return out;
}

export function hasPermission(perms: PermissionMap, module: ModuleKey, action: Action): boolean {
  return perms[module]?.[action] === true;
}

/** Converte o mapa em pares (módulo, ação) para persistência. */
export function toPairs(perms: PermissionMap): Array<{ module: ModuleKey; action: Action }> {
  const pairs: Array<{ module: ModuleKey; action: Action }> = [];
  for (const mod of MODULE_KEYS) {
    for (const [action, enabled] of Object.entries(perms[mod])) {
      if (enabled) pairs.push({ module: mod, action: action as Action });
    }
  }
  return pairs;
}

export function fromPairs(pairs: Array<{ module: string; action: string }>): PermissionMap {
  const out = emptyPermissions();
  for (const { module, action } of pairs) {
    if (isValidPermission(module, action)) out[module][action as Action] = true;
  }
  return out;
}
