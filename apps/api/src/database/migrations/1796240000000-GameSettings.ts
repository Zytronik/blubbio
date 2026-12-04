import type { MigrationInterface, QueryRunner } from 'typeorm';

// What the game always played, written out: migrations never change, so they don't read the
// code's defaults (SPRINT_SETTINGS and VERSUS_SETTINGS, which equal these).
const SPRINT = {
  rules: {
    columns: 8,
    rows: 15,
    deathRows: 3,
    colors: 7,
    minAngle: 12,
    maxAngle: 168,
    flightHitbox: 0.35,
    bagSize: 10,
    clearSize: 3,
  },
  previewSize: 5,
  floating: 'count',
  prefillRows: 7,
  prefillMessiness: 'v1',
  refillRows: 2,
  refillMessiness: 'v1',
  garbageMessiness: 'v1',
  messiness: {
    copyClean: {
      colors: 4,
      pairs: 3,
    },
    clean: {
      colors: 4,
      pairs: 3,
    },
    regular: {
      colors: 5,
      pairs: 1,
    },
    bad: {
      colors: 5,
      pairs: 0,
    },
    worst: {
      colors: 7,
      pairs: 0,
    },
    v1: {
      colors: 7,
      pairs: 1,
    },
  },
  attack: {
    byExtraBubbles: [
      {
        flat: 0,
        perCombo: 0,
        perHalfCombo: 1,
      },
      {
        flat: 2,
        perCombo: 1,
        perHalfCombo: 1,
      },
      {
        flat: 2,
        perCombo: 1,
        perHalfCombo: 0,
      },
    ],
    perfectClear: 7,
  },
  garbageDelay: 1000,
  maxGarbageAtOnce: 3,
  clearTarget: 100,
};

const VERSUS_OVERRIDES = {
  floating: 'drop',
  refillRows: 0,
  clearTarget: null,
};

// Game settings move into the database, editable by admins. Every sprint so far is the first
// season, played with the first sprint settings.
export class GameSettings1796240000000 implements MigrationInterface {
  name = 'GameSettings1796240000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "mode_settings" (
        "id" SERIAL NOT NULL,
        "mode" character varying(16) NOT NULL,
        "settings" jsonb NOT NULL,
        "since" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_mode_settings" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_mode_settings_mode" ON "mode_settings" ("mode", "id")`,
    );
    await queryRunner.query(`
      CREATE TABLE "game_configs" (
        "id" SERIAL NOT NULL,
        "config" jsonb NOT NULL,
        "saved_by" uuid,
        "saved_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_game_configs" PRIMARY KEY ("id"),
        CONSTRAINT "FK_game_configs_saved_by" FOREIGN KEY ("saved_by")
          REFERENCES "users"("id") ON DELETE SET NULL
      )
    `);
    const config = { general: SPRINT, modes: { sprint: {}, versus: VERSUS_OVERRIDES } };
    await queryRunner.query(`INSERT INTO "game_configs" ("config") VALUES ($1)`, [
      JSON.stringify(config),
    ]);
    await queryRunner.query(`INSERT INTO "mode_settings" ("mode", "settings") VALUES ($1, $2)`, [
      'sprint',
      JSON.stringify(SPRINT),
    ]);
    await queryRunner.query(`INSERT INTO "mode_settings" ("mode", "settings") VALUES ($1, $2)`, [
      'versus',
      JSON.stringify({ ...SPRINT, ...VERSUS_OVERRIDES }),
    ]);
    const sprintSettings = `(SELECT "id" FROM "mode_settings" WHERE "mode" = 'sprint')`;

    await queryRunner.query(`ALTER TABLE "games" ADD "settings_id" integer`);
    await queryRunner.query(
      `UPDATE "games" SET "settings_id" = ${sprintSettings} WHERE "mode" = 'sprint'`,
    );
    await queryRunner.query(`
      ALTER TABLE "games" ADD CONSTRAINT "FK_games_settings" FOREIGN KEY ("settings_id")
        REFERENCES "mode_settings"("id") ON DELETE RESTRICT
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_games_user_settings" ON "games" ("user_id", "settings_id", "duration_ms")`,
    );

    await queryRunner.query(`ALTER TABLE "sprint_bests" ADD "settings_id" integer`);
    await queryRunner.query(`UPDATE "sprint_bests" SET "settings_id" = ${sprintSettings}`);
    await queryRunner.query(`ALTER TABLE "sprint_bests" ALTER COLUMN "settings_id" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "sprint_bests" DROP CONSTRAINT "PK_sprint_bests"`);
    await queryRunner.query(`
      ALTER TABLE "sprint_bests" ADD CONSTRAINT "PK_sprint_bests"
        PRIMARY KEY ("user_id", "settings_id")
    `);
    await queryRunner.query(`
      ALTER TABLE "sprint_bests" ADD CONSTRAINT "FK_sprint_bests_settings" FOREIGN KEY ("settings_id")
        REFERENCES "mode_settings"("id") ON DELETE RESTRICT
    `);
    await queryRunner.query(`DROP INDEX "IDX_sprint_bests_time"`);
    await queryRunner.query(`DROP INDEX "IDX_sprint_bests_country_time"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_sprint_bests_time" ON "sprint_bests" ("settings_id", "time_ms", "achieved_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_sprint_bests_country_time" ON "sprint_bests" ("settings_id", "country", "time_ms", "achieved_at")`,
    );
  }

  // Keeps each player's best of the first season only.
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      DELETE FROM "sprint_bests" WHERE "settings_id" <>
        (SELECT min("id") FROM "mode_settings" WHERE "mode" = 'sprint')
    `);
    await queryRunner.query(`DROP INDEX "IDX_sprint_bests_time"`);
    await queryRunner.query(`DROP INDEX "IDX_sprint_bests_country_time"`);
    await queryRunner.query(
      `ALTER TABLE "sprint_bests" DROP CONSTRAINT "FK_sprint_bests_settings"`,
    );
    await queryRunner.query(`ALTER TABLE "sprint_bests" DROP CONSTRAINT "PK_sprint_bests"`);
    await queryRunner.query(`ALTER TABLE "sprint_bests" DROP COLUMN "settings_id"`);
    await queryRunner.query(
      `ALTER TABLE "sprint_bests" ADD CONSTRAINT "PK_sprint_bests" PRIMARY KEY ("user_id")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_sprint_bests_time" ON "sprint_bests" ("time_ms", "achieved_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_sprint_bests_country_time" ON "sprint_bests" ("country", "time_ms", "achieved_at")`,
    );
    await queryRunner.query(`DROP INDEX "IDX_games_user_settings"`);
    await queryRunner.query(`ALTER TABLE "games" DROP CONSTRAINT "FK_games_settings"`);
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "settings_id"`);
    await queryRunner.query(`DROP TABLE "game_configs"`);
    await queryRunner.query(`DROP INDEX "IDX_mode_settings_mode"`);
    await queryRunner.query(`DROP TABLE "mode_settings"`);
  }
}
