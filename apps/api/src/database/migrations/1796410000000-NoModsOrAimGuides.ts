import type { MigrationInterface, QueryRunner } from 'typeorm';

// Mods and the levels' aim line and landing bubble are gone: the aim line always shows whole, the
// landing bubble as `landingBubble` says. Only drawn or chosen before a run, so the versions
// change in place. Replays keep them: viewers ignore what they don't know.
export class NoModsOrAimGuides1796410000000 implements MigrationInterface {
  name = 'NoModsOrAimGuides1796410000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `UPDATE "mode_settings" SET "settings" = ("settings" - 'mods') || jsonb_build_object('levels',
         (SELECT jsonb_agg("level" - 'aimLine' - 'landing' ORDER BY "position")
          FROM jsonb_array_elements("settings" -> 'levels') WITH ORDINALITY AS "l"("level", "position")))`,
    );
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "mods"`);
  }

  // The settings stay without them: rules version 3 can't play these versions anyway.
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "games" ADD "mods" text array NOT NULL DEFAULT '{}'`);
  }
}
