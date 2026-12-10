import { createHash, randomBytes, scryptSync, timingSafeEqual } from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { cookies } from "next/headers";

export type HubRole = "ADMIN" | "STAFF" | "PARTNER";

export type HubUserPermissions = {
  /** STAFF only — ADMIN always true; PARTNER always false */
  view_costs: boolean;
  view_supplier_internals: boolean;
};

export type HubUser = {
  id: string;
  email: string;
  password_hash: string;
  role: HubRole;
  /** Linked CRM customer for PARTNER */
  customer_id: string | null;
  display_name: string;
  permissions: HubUserPermissions;
  created_at: string;
  updated_at: string;
};

export type HubSession = {
  token_hash: string;
  user_id: string;
  created_at: string;
  expires_at: string;
};

type AuthStore = {
  version: 1;
  users: HubUser[];
  sessions: HubSession[];
};

export const HUB_SESSION_COOKIE = "csh_hub_session";
const DATA_DIR = path.join(process.cwd(), ".data");
const AUTH_PATH = path.join(DATA_DIR, "hub-auth.json");
const SESSION_DAYS = 7;

let writeChain: Promise<unknown> = Promise.resolve();

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function hashPassword(password: string, salt?: string) {
  const s = salt ?? randomBytes(16).toString("hex");
  const hash = scryptSync(password, s, 64).toString("hex");
  return `scrypt$${s}$${hash}`;
}

function verifyPassword(password: string, stored: string) {
  const [algo, salt, hash] = stored.split("$");
  if (algo !== "scrypt" || !salt || !hash) return false;
  const next = scryptSync(password, salt, 64);
  const prev = Buffer.from(hash, "hex");
  if (prev.length !== next.length) return false;
  return timingSafeEqual(prev, next);
}

function defaultPermissions(role: HubRole): HubUserPermissions {
  if (role === "ADMIN") {
    return { view_costs: true, view_supplier_internals: true };
  }
  return { view_costs: false, view_supplier_internals: false };
}

function seedUsers(): HubUser[] {
  const now = new Date().toISOString();
  return [
    {
      id: "usr-admin",
      email: "admin@test.local",
      password_hash: hashPassword("TestAdmin!234"),
      role: "ADMIN",
      customer_id: null,
      display_name: "TEST Admin",
      permissions: defaultPermissions("ADMIN"),
      created_at: now,
      updated_at: now,
    },
    {
      id: "usr-staff",
      email: "staff@test.local",
      password_hash: hashPassword("TestStaff!234"),
      role: "STAFF",
      customer_id: null,
      display_name: "TEST Staff",
      permissions: defaultPermissions("STAFF"),
      created_at: now,
      updated_at: now,
    },
    {
      id: "usr-partner",
      email: "partner@test.local",
      password_hash: hashPassword("TestPartner!234"),
      role: "PARTNER",
      customer_id: "CUS-10021",
      display_name: "TEST Partner Nora",
      permissions: defaultPermissions("PARTNER"),
      created_at: now,
      updated_at: now,
    },
    {
      id: "usr-partner-b",
      email: "partner-b@test.local",
      password_hash: hashPassword("TestPartner!234"),
      role: "PARTNER",
      customer_id: "CUS-10044",
      display_name: "TEST Partner Harbor",
      permissions: defaultPermissions("PARTNER"),
      created_at: now,
      updated_at: now,
    },
  ];
}

async function readAuthStore(): Promise<AuthStore> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(AUTH_PATH, "utf8");
    const parsed = JSON.parse(raw) as AuthStore;
    if (parsed?.version !== 1 || !Array.isArray(parsed.users)) {
      throw new Error("invalid");
    }
    return parsed;
  } catch {
    const seeded: AuthStore = {
      version: 1,
      users: seedUsers(),
      sessions: [],
    };
    await fs.writeFile(AUTH_PATH, JSON.stringify(seeded, null, 2), "utf8");
    return seeded;
  }
}

async function writeAuthStore(store: AuthStore) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(AUTH_PATH, JSON.stringify(store, null, 2), "utf8");
}

async function withAuthStore<T>(
  mutator: (store: AuthStore) => T | Promise<T>,
): Promise<T> {
  const run = writeChain.then(async () => {
    const store = await readAuthStore();
    const result = await mutator(store);
    await writeAuthStore(store);
    return result;
  });
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export type PublicUser = {
  id: string;
  email: string;
  role: HubRole;
  customer_id: string | null;
  display_name: string;
  permissions: HubUserPermissions;
};

export function toPublicUser(user: HubUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    role: user.role,
    customer_id: user.customer_id,
    display_name: user.display_name,
    permissions: {
      view_costs:
        user.role === "ADMIN" ? true : Boolean(user.permissions.view_costs),
      view_supplier_internals:
        user.role === "ADMIN"
          ? true
          : Boolean(user.permissions.view_supplier_internals),
    },
  };
}

export async function loginHubUser(email: string, password: string) {
  const normalized = email.trim().toLowerCase();
  return withAuthStore(async (store) => {
    const user = store.users.find((u) => u.email.toLowerCase() === normalized);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return { ok: false as const, error: "Invalid email or password" };
    }
    const token = randomBytes(32).toString("hex");
    const now = Date.now();
    store.sessions = store.sessions.filter(
      (s) => new Date(s.expires_at).getTime() > now,
    );
    store.sessions.push({
      token_hash: hashToken(token),
      user_id: user.id,
      created_at: new Date(now).toISOString(),
      expires_at: new Date(now + SESSION_DAYS * 86400000).toISOString(),
    });
    return { ok: true as const, token, user: toPublicUser(user) };
  });
}

export async function logoutHubSession(token: string | undefined) {
  if (!token) return;
  await withAuthStore(async (store) => {
    const th = hashToken(token);
    store.sessions = store.sessions.filter((s) => s.token_hash !== th);
  });
}

export async function resolveHubUserFromToken(
  token: string | undefined,
): Promise<PublicUser | null> {
  if (!token) return null;
  const store = await readAuthStore();
  const th = hashToken(token);
  const now = Date.now();
  const session = store.sessions.find(
    (s) => s.token_hash === th && new Date(s.expires_at).getTime() > now,
  );
  if (!session) return null;
  const user = store.users.find((u) => u.id === session.user_id);
  return user ? toPublicUser(user) : null;
}

export async function getRequestHubUser(): Promise<PublicUser | null> {
  const jar = await cookies();
  const token = jar.get(HUB_SESSION_COOKIE)?.value;
  return resolveHubUserFromToken(token);
}

export async function listHubUsers(): Promise<PublicUser[]> {
  const store = await readAuthStore();
  return store.users.map(toPublicUser);
}

export async function updateStaffPermissions(input: {
  actor: PublicUser;
  user_id: string;
  permissions: HubUserPermissions;
}) {
  if (input.actor.role !== "ADMIN") {
    return { ok: false as const, error: "Only ADMIN can change permissions" };
  }
  return withAuthStore(async (store) => {
    const user = store.users.find((u) => u.id === input.user_id);
    if (!user) return { ok: false as const, error: "User not found" };
    if (user.role !== "STAFF") {
      return { ok: false as const, error: "Only STAFF permissions are editable" };
    }
    user.permissions = {
      view_costs: Boolean(input.permissions.view_costs),
      view_supplier_internals: Boolean(
        input.permissions.view_supplier_internals,
      ),
    };
    user.updated_at = new Date().toISOString();
    return { ok: true as const, user: toPublicUser(user) };
  });
}

export function canViewCosts(user: PublicUser) {
  return user.role === "ADMIN" || user.permissions.view_costs;
}

export function canViewSupplierInternals(user: PublicUser) {
  return user.role === "ADMIN" || user.permissions.view_supplier_internals;
}

export function requireRole(user: PublicUser | null, roles: HubRole[]) {
  if (!user) return { ok: false as const, error: "Unauthorized", status: 401 };
  if (!roles.includes(user.role)) {
    return { ok: false as const, error: "Forbidden", status: 403 };
  }
  return { ok: true as const, user };
}
