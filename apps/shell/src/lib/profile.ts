import neo4j from 'neo4j-driver';
import type { TokenPayload } from './oidc';

let _driver: ReturnType<typeof neo4j.driver> | null = null;

function getDriver() {
  if (!_driver) {
    const uri      = (import.meta.env?.NEO4J_USER_DATA_URI      ?? process.env.NEO4J_USER_DATA_URI) as string;
    const user     = (import.meta.env?.NEO4J_USER_DATA_USER     ?? process.env.NEO4J_USER_DATA_USER ?? 'neo4j') as string;
    const password = (import.meta.env?.NEO4J_USER_DATA_PASSWORD ?? process.env.NEO4J_USER_DATA_PASSWORD ?? '') as string;
    _driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }
  return _driver;
}

export interface UserProfile {
  sub: string;
  email: string;
  displayName: string;
  role: 'practitioner' | 'admin';
  createdAt: string;
  lastSeenAt: string;
}

export async function upsertUser(claims: TokenPayload): Promise<UserProfile> {
  const session = getDriver().session();
  try {
    const result = await session.run(
      `MERGE (u:User {sub: $sub})
       ON CREATE SET
         u.email        = $email,
         u.display_name = $name,
         u.created_at   = datetime(),
         u.role         = 'practitioner'
       ON MATCH SET
         u.email        = $email,
         u.display_name = $name,
         u.last_seen_at = datetime()
       RETURN u`,
      { sub: claims.sub, email: claims.email, name: claims.name }
    );
    const u = result.records[0].get('u').properties;
    return {
      sub:         u.sub,
      email:       u.email,
      displayName: u.display_name,
      role:        u.role,
      createdAt:   u.created_at?.toString() ?? '',
      lastSeenAt:  u.last_seen_at?.toString() ?? u.created_at?.toString() ?? '',
    };
  } finally {
    await session.close();
  }
}

export async function fetchUser(sub: string): Promise<UserProfile | null> {
  const session = getDriver().session();
  try {
    const result = await session.run(
      `MATCH (u:User {sub: $sub}) RETURN u`,
      { sub }
    );
    if (!result.records.length) return null;
    const u = result.records[0].get('u').properties;
    return {
      sub:         u.sub,
      email:       u.email,
      displayName: u.display_name,
      role:        u.role,
      createdAt:   u.created_at?.toString() ?? '',
      lastSeenAt:  u.last_seen_at?.toString() ?? '',
    };
  } finally {
    await session.close();
  }
}
