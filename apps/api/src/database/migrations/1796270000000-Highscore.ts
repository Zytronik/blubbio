import type { MigrationInterface, QueryRunner } from 'typeorm';

interface Level {
  from: number;
  messiness: string;
  garbageDelay: number;
  pushEvery: number | null;
  pushRows: number;
  aimLine: number;
  landing: number;
  scoreMultiplier: number;
}

const LEVEL: Level = {
  from: 0,
  messiness: 'regular',
  garbageDelay: 1000,
  pushEvery: null,
  pushRows: 1,
  aimLine: 100,
  landing: 100,
  scoreMultiplier: 100,
};

const SCORE = {
  byExtraBubbles: [
    { flat: 30, perCombo: 10, perHalfCombo: 0 },
    { flat: 100, perCombo: 20, perHalfCombo: 0 },
    { flat: 250, perCombo: 30, perHalfCombo: 0 },
  ],
  perfectClear: 1000,
  perBubble: 10,
  perDropped: 20,
  bounceClear: 50,
};

const NO_MODS = {
  noLanding: null,
  noAimLine: null,
  messy: null,
  easy: null,
  rush: null,
  pressure: null,
  noHold: null,
  shortQueue: null,
};

const ALL_MODS = {
  noLanding: { multiplier: 106 },
  noAimLine: { multiplier: 112 },
  messy: { multiplier: 115, messiness: 'worst' },
  easy: { multiplier: 60, messiness: 'clean' },
  rush: { multiplier: 110, garbageDelay: 500 },
  pressure: { multiplier: 120, pushEvery: 10_000, pushRows: 1 },
  noHold: { multiplier: 108 },
  shortQueue: { multiplier: 105, previewSize: 1 },
};

// Messiness steps up every 30 s.
const TIMED: Level[] = [
  { ...LEVEL, messiness: 'clean' },
  { ...LEVEL, from: 30_000, scoreMultiplier: 125 },
  { ...LEVEL, from: 60_000, messiness: 'bad', scoreMultiplier: 150 },
  { ...LEVEL, from: 90_000, messiness: 'worst', scoreMultiplier: 200 },
];

// Each prototype's own: first guesses for playtests.
const VARIANTS: Record<string, object> = {
  steady: { levelBy: 'time', levels: [LEVEL] },
  rising: {
    levelBy: 'cleared',
    levels: [
      LEVEL,
      { ...LEVEL, from: 40, garbageDelay: 900, scoreMultiplier: 125 },
      {
        ...LEVEL,
        from: 90,
        messiness: 'bad',
        garbageDelay: 800,
        pushEvery: 12_000,
        scoreMultiplier: 150,
      },
      {
        ...LEVEL,
        from: 150,
        messiness: 'bad',
        garbageDelay: 700,
        pushEvery: 9000,
        scoreMultiplier: 175,
      },
      {
        ...LEVEL,
        from: 220,
        messiness: 'worst',
        garbageDelay: 600,
        pushEvery: 7000,
        scoreMultiplier: 200,
      },
      {
        ...LEVEL,
        from: 300,
        messiness: 'worst',
        garbageDelay: 500,
        pushEvery: 5000,
        scoreMultiplier: 250,
      },
    ],
  },
  timed: { levelBy: 'time', levels: TIMED },
  fading: {
    levelBy: 'time',
    levels: TIMED.map((level, index) => ({
      ...level,
      aimLine: [100, 66, 33, 0][index],
      landing: [100, 50, 0, 0][index],
    })),
  },
  mods: { levelBy: 'time', levels: [LEVEL], mods: ALL_MODS },
};

// Highscore: two minutes for as many points as possible, in five variants played side by side.
// Each mode's settings get a variant; sprint and versus have one, `standard`. Sprint bests become
// solo bests: a time or points, whichever the mode ranks.
export class Highscore1796270000000 implements MigrationInterface {
  name = 'Highscore1796270000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "mode_settings" ADD "variant" character varying(16) NOT NULL DEFAULT 'standard'`,
    );
    await queryRunner.query(`DROP INDEX "IDX_mode_settings_mode"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_mode_settings_variant" ON "mode_settings" ("mode", "variant", "id")`,
    );

    // The board and the tables sprint plays today, with highscore's own on top
    const [sprint]: { settings: Record<string, unknown> }[] = await queryRunner.query(
      `SELECT "settings" FROM "mode_settings" WHERE "mode" = 'sprint' ORDER BY "id" DESC LIMIT 1`,
    );
    const base = {
      ...sprint?.settings,
      previewSize: 5,
      hold: true,
      prefillRows: 7,
      prefillMessiness: 'regular',
      refillRows: 2,
      floating: 'drop',
      clearTarget: null,
      timeLimit: 120_000,
      score: SCORE,
      mods: NO_MODS,
    };
    for (const [variant, own] of Object.entries(VARIANTS)) {
      await queryRunner.query(
        `INSERT INTO "mode_settings" ("mode", "variant", "settings") VALUES ('highscore', $1, $2)`,
        [variant, JSON.stringify({ ...base, ...own })],
      );
    }

    await queryRunner.query(`ALTER TABLE "sprint_bests" RENAME TO "solo_bests"`);
    await queryRunner.query(`ALTER TABLE "solo_bests" RENAME COLUMN "time_ms" TO "result"`);
    await this.renameKeys(queryRunner, 'sprint_bests', 'solo_bests');
    await queryRunner.query(
      `ALTER INDEX "IDX_sprint_bests_time" RENAME TO "IDX_solo_bests_result"`,
    );
    await queryRunner.query(
      `ALTER INDEX "IDX_sprint_bests_country_time" RENAME TO "IDX_solo_bests_country_result"`,
    );

    await queryRunner.query(`ALTER TABLE "games" ADD "mods" text array NOT NULL DEFAULT '{}'`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "mods"`);

    await queryRunner.query(
      `ALTER INDEX "IDX_solo_bests_result" RENAME TO "IDX_sprint_bests_time"`,
    );
    await queryRunner.query(
      `ALTER INDEX "IDX_solo_bests_country_result" RENAME TO "IDX_sprint_bests_country_time"`,
    );
    await queryRunner.query(`
      DELETE FROM "solo_bests" WHERE "settings_id" IN
        (SELECT "id" FROM "mode_settings" WHERE "mode" = 'highscore')
    `);
    await this.renameKeys(queryRunner, 'solo_bests', 'sprint_bests');
    await queryRunner.query(`ALTER TABLE "solo_bests" RENAME COLUMN "result" TO "time_ms"`);
    await queryRunner.query(`ALTER TABLE "solo_bests" RENAME TO "sprint_bests"`);

    await queryRunner.query(`
      DELETE FROM "replays" WHERE "id" IN (SELECT "replay_id" FROM "games" WHERE "mode" = 'highscore')
    `);
    await queryRunner.query(`DELETE FROM "games" WHERE "mode" = 'highscore'`);
    await queryRunner.query(`DELETE FROM "mode_settings" WHERE "mode" = 'highscore'`);
    await queryRunner.query(`DROP INDEX "IDX_mode_settings_variant"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_mode_settings_mode" ON "mode_settings" ("mode", "id")`,
    );
    await queryRunner.query(`ALTER TABLE "mode_settings" DROP COLUMN "variant"`);
  }

  // Its keys are named after the table, which is `solo_bests` while they're renamed.
  private async renameKeys(queryRunner: QueryRunner, from: string, to: string): Promise<void> {
    for (const key of ['PK_%s', 'FK_%s_user', 'FK_%s_settings', 'FK_%s_game']) {
      const [before, after] = [key.replace('%s', from), key.replace('%s', to)];
      await queryRunner.query(
        `ALTER TABLE "solo_bests" RENAME CONSTRAINT "${before}" TO "${after}"`,
      );
    }
  }
}
