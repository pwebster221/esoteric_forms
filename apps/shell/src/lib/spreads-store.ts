import neo4j from 'neo4j-driver';

// Reads the canonical :Spread definitions from the dashboard's instance
// (NEO4J_SPREADS_* → 10.20.0.180:7688), so the intake form and the dashboard
// share one source of truth for spreads.
let _driver: ReturnType<typeof neo4j.driver> | null = null;
function getDriver() {
  if (!_driver) {
    const uri      = (import.meta.env?.NEO4J_SPREADS_URI      ?? process.env.NEO4J_SPREADS_URI) as string;
    const user     = (import.meta.env?.NEO4J_SPREADS_USER     ?? process.env.NEO4J_SPREADS_USER ?? 'neo4j') as string;
    const password = (import.meta.env?.NEO4J_SPREADS_PASSWORD ?? process.env.NEO4J_SPREADS_PASSWORD ?? '') as string;
    _driver = neo4j.driver(uri, neo4j.auth.basic(user, password));
  }
  return _driver;
}

export interface FormCardSlot {
  order: number; position: string | null; side: string | null;
  card: string | null; label: string | null; hasLabelInput: boolean;
}
export interface SpreadDef {
  slug: string; label: string; slots: FormCardSlot[]; interpretationKeys: string[];
}

function toNum(v: any): number {
  return v == null ? 0 : (typeof v?.toNumber === 'function' ? v.toNumber() : Number(v));
}

export async function fetchSpreadDefs(): Promise<SpreadDef[]> {
  const session = getDriver().session();
  try {
    const res = await session.run(`
      MATCH (sp:Spread)
      RETURN sp.spread_type AS slug,
             coalesce(sp.name, sp.short_name, sp.spread_type) AS label,
             sp.form_slots_json AS slotsJson, sp.interpretation_keys AS keys,
             sp.position_count AS positionCount, sp.position_names AS positionNames
      ORDER BY sp.position_count, sp.name
    `);
    return res.records.map((r) => {
      const slug = r.get('slug') as string;
      let slots: FormCardSlot[] = [];
      const slotsJson = r.get('slotsJson') as string | null;
      if (slotsJson) { try { slots = JSON.parse(slotsJson); } catch { slots = []; } }
      if (!slots.length) {
        const names = (r.get('positionNames') as string[] | null) || [];
        const count = names.length || toNum(r.get('positionCount'));
        slots = Array.from({ length: count }, (_, i) => ({
          order: i + 1, position: names[i] || null, side: null,
          card: null, label: null, hasLabelInput: !names[i],
        }));
      }
      const keys = r.get('keys') as string[] | null;
      return { slug, label: r.get('label') as string, slots,
        interpretationKeys: (keys && keys.length) ? keys : ['main'] };
    });
  } finally {
    await session.close();
  }
}
