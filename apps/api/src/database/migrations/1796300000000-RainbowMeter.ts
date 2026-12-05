import type { MigrationInterface, QueryRunner } from 'typeorm';

// In tenths, as `DEFAULT_RAINBOW`
const RAINBOW = {
  full: 200,
  byExtraBubbles: [10, 20, 30, 40],
  byCombo: [0, 10, 20, 30, 30, 50],
  perMiss: 5,
  fromRainbow: 100,
  start: 0,
  carried: 0,
};

// The rainbow meter: off in every version so far, so they play as they did. Each versus variant
// gets a new version with the meter on.
export class RainbowMeter1796300000000 implements MigrationInterface {
  name = 'RainbowMeter1796300000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "mode_settings" SET "settings" = "settings" || '{"rainbow": null}'::jsonb`,
    );
    await queryRunner.query(
      `
      INSERT INTO "mode_settings" ("mode", "variant", "settings")
      SELECT DISTINCT ON ("variant") "mode", "variant",
        "settings" || jsonb_build_object('rainbow', $1::jsonb)
      FROM "mode_settings" WHERE "mode" = 'versus'
      ORDER BY "variant", "id" DESC
      `,
      [JSON.stringify(RAINBOW)],
    );
  }

  // The new versus versions stay, as games may name them, without the meter.
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "mode_settings" SET "settings" = "settings" - 'rainbow'`);
  }
}
