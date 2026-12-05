import type { MigrationInterface, QueryRunner } from 'typeorm';

// The aim line's length, as games show it now. It's only drawn, so every version and replay
// keeps its season and plays as it did.
export class AimLength1796320000000 implements MigrationInterface {
  name = 'AimLength1796320000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['mode_settings', 'replays']) {
      await queryRunner.query(
        `UPDATE "${table}" SET "settings" = "settings" || '{"aimLength": 50}'::jsonb WHERE NOT "settings" ? 'aimLength'`,
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['mode_settings', 'replays']) {
      await queryRunner.query(`UPDATE "${table}" SET "settings" = "settings" - 'aimLength'`);
    }
  }
}
