import type { MigrationInterface, QueryRunner } from 'typeorm';

type Settings = Record<string, unknown> & {
  rules: Record<string, unknown>;
  burning: { perBag: number; everyBags: number; multiplier: number };
  attack: Record<string, unknown>;
  score: Record<string, unknown> | null;
};

const GLOBAL_RULES = ['bagSize'];
const GLOBAL = ['previewSize', 'aimLength', 'rainbow'];
// Only lobbies change these, and the aim angles never change: admins save them as they are here.
const LOBBY_RULES = {
  columns: 8,
  rows: 15,
  deathRows: 3,
  flightHitbox: 0.35,
  colors: 7,
  clearSize: 3,
  minAngle: 12,
  maxAngle: 168,
};

// % of the prefilled rows of each messiness
const PREFILL_MESSINESS = { copyClean: 60, clean: 10, regular: 10, bad: 10, worst: 10, v1: 0 };

// Rules version 3: prefilled rows of weighted messiness, hold once per shot, burning from a chosen
// bag, and a burning clear's multiplier in the attack and points tables. Every variant gets a new
// version whose global settings are ranked's; the standard versus variant goes, as rooms now carry
// their own settings. Old versions keep their shape: replays played under them carry their own
// settings.
export class GlobalSettings1796350000000 implements MigrationInterface {
  name = 'GlobalSettings1796350000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const latest: { mode: string; variant: string; settings: Settings }[] = await queryRunner.query(
      `SELECT DISTINCT ON ("mode", "variant") "mode", "variant", "settings" FROM "mode_settings"
       WHERE NOT ("mode" = 'versus' AND "variant" = 'standard') ORDER BY "mode", "variant", "id" DESC`,
    );
    const ranked = latest.find((row) => row.mode === 'versus' && row.variant === 'ranked');
    if (!ranked) throw new Error('No ranked settings');
    const from = ranked.settings;
    for (const { mode, variant, settings } of latest) {
      const next = {
        ...settings,
        ...Object.fromEntries(GLOBAL.map((key) => [key, from[key]])),
        rules: {
          ...settings.rules,
          ...Object.fromEntries(GLOBAL_RULES.map((key) => [key, from.rules[key]])),
          ...LOBBY_RULES,
        },
        hold: 'once',
        prefillMessiness: PREFILL_MESSINESS,
        burning: { perBag: from.burning.perBag, everyBags: from.burning.everyBags, fromBag: 1 },
        attack: { ...from.attack, burningClear: from.burning.multiplier },
        score: settings.score && { ...settings.score, burningClear: settings.burning.multiplier },
      };
      await queryRunner.query(
        `INSERT INTO "mode_settings" ("mode", "variant", "settings") VALUES ($1, $2, $3)`,
        [mode, variant, JSON.stringify(next)],
      );
    }
  }

  // The new versions stay, as games may name them; the old ones still hold the old shape.
  async down(): Promise<void> {}
}
