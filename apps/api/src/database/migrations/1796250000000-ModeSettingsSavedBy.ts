import type { MigrationInterface, QueryRunner } from 'typeorm';

// Admins edit each mode's settings whole: no general settings to save apart any more. Who saved
// a version moves onto it.
export class ModeSettingsSavedBy1796250000000 implements MigrationInterface {
  name = 'ModeSettingsSavedBy1796250000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "mode_settings" ADD "saved_by" uuid`);
    await queryRunner.query(`
      ALTER TABLE "mode_settings" ADD CONSTRAINT "FK_mode_settings_saved_by" FOREIGN KEY ("saved_by")
        REFERENCES "users"("id") ON DELETE SET NULL
    `);
    await queryRunner.query(`
      UPDATE "mode_settings" SET "saved_by" = (
        SELECT "saved_by" FROM "game_configs"
        WHERE "game_configs"."saved_at" <= "mode_settings"."since"
        ORDER BY "game_configs"."id" DESC LIMIT 1
      )
    `);
    await queryRunner.query(`DROP TABLE "game_configs"`);
  }

  // The configs come back as each mode's current settings, with nothing to override.
  async down(queryRunner: QueryRunner): Promise<void> {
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
    await queryRunner.query(`
      INSERT INTO "game_configs" ("config")
      SELECT jsonb_build_object(
        'general', (SELECT "settings" FROM "mode_settings" WHERE "mode" = 'sprint'
                    ORDER BY "id" DESC LIMIT 1),
        'modes', jsonb_build_object(
          'sprint', '{}'::jsonb,
          'versus', (SELECT "settings" - 'rules' FROM "mode_settings" WHERE "mode" = 'versus'
                     ORDER BY "id" DESC LIMIT 1)))
    `);
    await queryRunner.query(
      `ALTER TABLE "mode_settings" DROP CONSTRAINT "FK_mode_settings_saved_by"`,
    );
    await queryRunner.query(`ALTER TABLE "mode_settings" DROP COLUMN "saved_by"`);
  }
}
