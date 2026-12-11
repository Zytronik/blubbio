import type { MigrationInterface, QueryRunner } from 'typeorm';

// Seasons become their own rows instead of being each settings version: while the game is in
// alpha, settings change several times an hour, and each change emptied the leaderboards. Every
// mode gets one season, the Alpha Stage, that all its settings versions belong to; a new season
// is a new row. Each player keeps their best across the old seasons (sprints rank lowest first).
// Going back gives each best the settings version of its game.
export class AlphaStage1796910000000 implements MigrationInterface {
  name = 'AlphaStage1796910000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "seasons" ("id" SERIAL NOT NULL, "mode" character varying(16) NOT NULL, "name" character varying(64) NOT NULL, "since" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_seasons" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(`CREATE INDEX "IDX_seasons_mode" ON "seasons" ("mode", "id")`);
    await queryRunner.query(
      `INSERT INTO "seasons" ("mode", "name", "since")
       SELECT "mode", 'Alpha Stage', MIN("since") FROM "mode_settings" GROUP BY "mode" ORDER BY "mode"`,
    );

    await queryRunner.query(`ALTER TABLE "mode_settings" ADD "season_id" integer`);
    await queryRunner.query(
      `UPDATE "mode_settings" AS "m" SET "season_id" = "s"."id" FROM "seasons" AS "s"
       WHERE "s"."mode" = "m"."mode"`,
    );
    await queryRunner.query(`ALTER TABLE "mode_settings" ALTER COLUMN "season_id" SET NOT NULL`);
    await queryRunner.query(
      `ALTER TABLE "mode_settings" ADD CONSTRAINT "FK_mode_settings_season" FOREIGN KEY ("season_id") REFERENCES "seasons"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );

    await queryRunner.query(`ALTER TABLE "solo_bests" ADD "season_id" integer`);
    await queryRunner.query(
      `UPDATE "solo_bests" AS "b" SET "season_id" = "m"."season_id" FROM "mode_settings" AS "m"
       WHERE "m"."id" = "b"."settings_id"`,
    );
    await queryRunner.query(
      `DELETE FROM "solo_bests" AS "b" USING (
         SELECT "o"."user_id", "o"."settings_id", ROW_NUMBER() OVER (
           PARTITION BY "o"."user_id", "o"."season_id"
           ORDER BY CASE WHEN "m"."mode" = 'sprint' THEN "o"."result" ELSE -"o"."result" END,
             "o"."achieved_at"
         ) AS "place"
         FROM "solo_bests" AS "o" JOIN "mode_settings" AS "m" ON "m"."id" = "o"."settings_id"
       ) AS "r"
       WHERE "r"."user_id" = "b"."user_id" AND "r"."settings_id" = "b"."settings_id"
         AND "r"."place" > 1`,
    );
    await this.dropKeys(queryRunner, 'FK_solo_bests_settings');
    await queryRunner.query(`ALTER TABLE "solo_bests" DROP COLUMN "settings_id"`);
    await queryRunner.query(`ALTER TABLE "solo_bests" ALTER COLUMN "season_id" SET NOT NULL`);
    await this.addKeys(queryRunner, 'season_id', 'FK_solo_bests_season', `"seasons"("id")`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "solo_bests" ADD "settings_id" integer`);
    await queryRunner.query(
      `UPDATE "solo_bests" AS "b" SET "settings_id" = "g"."settings_id" FROM "games" AS "g"
       WHERE "g"."id" = "b"."game_id"`,
    );
    await this.dropKeys(queryRunner, 'FK_solo_bests_season');
    await queryRunner.query(`ALTER TABLE "solo_bests" DROP COLUMN "season_id"`);
    await queryRunner.query(`ALTER TABLE "solo_bests" ALTER COLUMN "settings_id" SET NOT NULL`);
    await this.addKeys(
      queryRunner,
      'settings_id',
      'FK_solo_bests_settings',
      `"mode_settings"("id")`,
    );

    await queryRunner.query(
      `ALTER TABLE "mode_settings" DROP CONSTRAINT "FK_mode_settings_season"`,
    );
    await queryRunner.query(`ALTER TABLE "mode_settings" DROP COLUMN "season_id"`);
    await queryRunner.query(`DROP INDEX "IDX_seasons_mode"`);
    await queryRunner.query(`DROP TABLE "seasons"`);
  }

  private async dropKeys(queryRunner: QueryRunner, foreignKey: string): Promise<void> {
    await queryRunner.query(`ALTER TABLE "solo_bests" DROP CONSTRAINT "${foreignKey}"`);
    await queryRunner.query(`ALTER TABLE "solo_bests" DROP CONSTRAINT "PK_solo_bests"`);
    await queryRunner.query(`DROP INDEX "IDX_solo_bests_result"`);
    await queryRunner.query(`DROP INDEX "IDX_solo_bests_country_result"`);
  }

  private async addKeys(
    queryRunner: QueryRunner,
    column: string,
    foreignKey: string,
    references: string,
  ): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "solo_bests" ADD CONSTRAINT "PK_solo_bests" PRIMARY KEY ("user_id", "${column}")`,
    );
    await queryRunner.query(
      `ALTER TABLE "solo_bests" ADD CONSTRAINT "${foreignKey}" FOREIGN KEY ("${column}") REFERENCES ${references} ON DELETE RESTRICT ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_solo_bests_result" ON "solo_bests" ("${column}", "result", "achieved_at")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_solo_bests_country_result" ON "solo_bests" ("${column}", "country", "result", "achieved_at")`,
    );
  }
}
