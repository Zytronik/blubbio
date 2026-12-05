import type { MigrationInterface, QueryRunner } from 'typeorm';

const OFF = { perBag: 0, everyBags: 1, multiplier: 200 };

// Burning bubbles: off in every version so far, so they play as they did. Each versus variant
// gets a new version with one burning bubble in every bag.
export class BurningBubbles1796290000000 implements MigrationInterface {
  name = 'BurningBubbles1796290000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "mode_settings" SET "settings" = "settings" || jsonb_build_object('burning', $1::jsonb)`,
      [JSON.stringify(OFF)],
    );
    await queryRunner.query(
      `
      INSERT INTO "mode_settings" ("mode", "variant", "settings")
      SELECT DISTINCT ON ("variant") "mode", "variant",
        "settings" || jsonb_build_object('burning', $1::jsonb)
      FROM "mode_settings" WHERE "mode" = 'versus'
      ORDER BY "variant", "id" DESC
      `,
      [JSON.stringify({ ...OFF, perBag: 1 })],
    );
  }

  // The new versus versions stay, as games may name them, without burning.
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "mode_settings" SET "settings" = "settings" - 'burning'`);
  }
}
