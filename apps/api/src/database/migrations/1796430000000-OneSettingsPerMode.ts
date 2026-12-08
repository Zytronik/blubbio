import type { MigrationInterface, QueryRunner } from 'typeorm';

// Each mode has one line of settings: its seasons are its rows. Each mode keeps the variant it
// plays; rows of its other variants go when no game, best or news names them (only the prototype
// rounds' seeds, never played on a live database). A mode still holding rows of another variant
// refuses, rather than mixing their seasons. Going back gives each mode its kept variant, without
// the deleted rows.
const VARIANTS: Record<string, string> = {
  sprint: 'standard',
  versus: 'ranked',
  highscore: 'rising',
  survival: 'classic',
};

export class OneSettingsPerMode1796430000000 implements MigrationInterface {
  name = 'OneSettingsPerMode1796430000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [mode, variant] of Object.entries(VARIANTS)) {
      await queryRunner.query(
        `DELETE FROM "mode_settings" AS "s" WHERE "mode" = $1 AND "variant" <> $2
         AND NOT EXISTS (SELECT 1 FROM "games" WHERE "settings_id" = "s"."id")
         AND NOT EXISTS (SELECT 1 FROM "solo_bests" WHERE "settings_id" = "s"."id")
         AND NOT EXISTS (SELECT 1 FROM "news" WHERE "settings_id" = "s"."id")`,
        [mode, variant],
      );
    }
    const mixed: { mode: string }[] = await queryRunner.query(
      `SELECT "mode" FROM "mode_settings" GROUP BY "mode" HAVING COUNT(DISTINCT "variant") > 1`,
    );
    if (mixed.length > 0) {
      throw new Error(
        `More than one variant in ${mixed.map(({ mode }) => mode).join(', ')}: settle on one first.`,
      );
    }
    await queryRunner.query(`DROP INDEX "IDX_mode_settings_variant"`);
    await queryRunner.query(`ALTER TABLE "mode_settings" DROP COLUMN "variant"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_mode_settings_mode" ON "mode_settings" ("mode", "id")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_mode_settings_mode"`);
    await queryRunner.query(
      `ALTER TABLE "mode_settings" ADD "variant" character varying(16) NOT NULL DEFAULT 'standard'`,
    );
    for (const [mode, variant] of Object.entries(VARIANTS)) {
      await queryRunner.query(`UPDATE "mode_settings" SET "variant" = $1 WHERE "mode" = $2`, [
        variant,
        mode,
      ]);
    }
    await queryRunner.query(
      `CREATE INDEX "IDX_mode_settings_variant" ON "mode_settings" ("mode", "variant", "id")`,
    );
  }
}
