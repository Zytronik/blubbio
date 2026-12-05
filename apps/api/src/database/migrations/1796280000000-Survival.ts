import type { MigrationInterface, QueryRunner } from 'typeorm';

const LEVEL = {
  messiness: 'clean',
  garbageDelay: 1000,
  pushRows: 1,
  aimLine: 100,
  landing: 100,
  scoreMultiplier: 100,
};

// A row every 8 s, ×0.85 every 30 s, down to 1 s
const PUSH_EVERY = [
  8000, 6800, 5780, 4913, 4176, 3550, 3017, 2565, 2180, 1853, 1575, 1339, 1138, 1000,
];

// The levels both variants play: pressure grows every 30 s. More rows per push from 3:00 and 5:00,
// messier rows from 1:00, 2:00 and 3:00.
const LEVELS = PUSH_EVERY.map((pushEvery, index) => {
  const from = index * 30_000;
  const messiness = ['clean', 'regular', 'bad', 'worst'][Math.min(3, Math.floor(from / 60_000))];
  const pushRows = from >= 300_000 ? 3 : from >= 180_000 ? 2 : 1;
  return { ...LEVEL, from, messiness, pushEvery, pushRows };
});

const VARIANTS: Record<string, number[]> = {
  classic: [],
  headStart: [60_000, 120_000, 180_000],
};

// Survival: two rows at the start and rows pushed ever faster, until the player dies. Head starts
// let a run start further along the levels; every other mode offers none.
export class Survival1796280000000 implements MigrationInterface {
  name = 'Survival1796280000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "mode_settings" SET "settings" = "settings" || '{"headStarts": []}'::jsonb`,
    );
    await queryRunner.query(`ALTER TABLE "games" ADD "head_start_ms" integer NOT NULL DEFAULT 0`);

    // The board and the tables sprint plays today, with survival's own on top
    const [sprint]: { settings: Record<string, unknown> }[] = await queryRunner.query(
      `SELECT "settings" FROM "mode_settings" WHERE "mode" = 'sprint' ORDER BY "id" DESC LIMIT 1`,
    );
    const base = {
      ...sprint?.settings,
      previewSize: 5,
      hold: true,
      prefillRows: 2,
      prefillMessiness: 'clean',
      refillRows: 0,
      floating: 'drop',
      clearTarget: null,
      timeLimit: null,
      score: null,
      levelBy: 'time',
      levels: LEVELS,
    };
    for (const [variant, headStarts] of Object.entries(VARIANTS)) {
      await queryRunner.query(
        `INSERT INTO "mode_settings" ("mode", "variant", "settings") VALUES ('survival', $1, $2)`,
        [variant, JSON.stringify({ ...base, headStarts })],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "solo_bests" WHERE "settings_id" IN
        (SELECT "id" FROM "mode_settings" WHERE "mode" = 'survival')
    `);
    await queryRunner.query(`
      DELETE FROM "replays" WHERE "id" IN (SELECT "replay_id" FROM "games" WHERE "mode" = 'survival')
    `);
    await queryRunner.query(`DELETE FROM "games" WHERE "mode" = 'survival'`);
    await queryRunner.query(`DELETE FROM "mode_settings" WHERE "mode" = 'survival'`);
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "head_start_ms"`);
    await queryRunner.query(`UPDATE "mode_settings" SET "settings" = "settings" - 'headStarts'`);
  }
}
