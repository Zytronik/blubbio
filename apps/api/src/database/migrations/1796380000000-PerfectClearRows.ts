import type { MigrationInterface, QueryRunner } from 'typeorm';

// Garbage rows a perfect clear queues on the player's own board: none so far, everywhere, which
// plays as before, so no version changes. Ranked then gets a version that refills one.
export class PerfectClearRows1796380000000 implements MigrationInterface {
  name = 'PerfectClearRows1796380000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['mode_settings', 'replays']) {
      await queryRunner.query(
        `UPDATE "${table}" SET "settings" = "settings" || '{"perfectClearRows": 0}'::jsonb WHERE NOT "settings" ? 'perfectClearRows'`,
      );
    }
    await queryRunner.query(
      `INSERT INTO "mode_settings" ("mode", "variant", "settings")
       SELECT "mode", "variant", "settings" || '{"perfectClearRows": 1}'::jsonb FROM "mode_settings"
       WHERE "mode" = 'versus' AND "variant" = 'ranked' ORDER BY "id" DESC LIMIT 1`,
    );
  }

  // The ranked version stays, as games may name it.
  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['mode_settings', 'replays']) {
      await queryRunner.query(`UPDATE "${table}" SET "settings" = "settings" - 'perfectClearRows'`);
    }
  }
}
