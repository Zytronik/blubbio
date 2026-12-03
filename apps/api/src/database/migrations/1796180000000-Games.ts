import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Games1796180000000 implements MigrationInterface {
  name = 'Games1796180000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "games" (
        "id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "mode" character varying(16) NOT NULL,
        "status" character varying(8) NOT NULL,
        "duration_ms" integer NOT NULL,
        "stats" jsonb NOT NULL,
        "played_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_games" PRIMARY KEY ("id"),
        CONSTRAINT "FK_games_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_games_user_mode" ON "games" ("user_id", "mode", "played_at")`,
    );

    await queryRunner.query(`
      CREATE TABLE "sprint_bests" (
        "user_id" uuid NOT NULL,
        "game_id" uuid NOT NULL,
        "time_ms" integer NOT NULL,
        "shots_per_second" real NOT NULL,
        "achieved_at" TIMESTAMP WITH TIME ZONE NOT NULL,
        CONSTRAINT "PK_sprint_bests" PRIMARY KEY ("user_id"),
        CONSTRAINT "FK_sprint_bests_user" FOREIGN KEY ("user_id")
          REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
        CONSTRAINT "FK_sprint_bests_game" FOREIGN KEY ("game_id")
          REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE NO ACTION
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_sprint_bests_time" ON "sprint_bests" ("time_ms", "achieved_at")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP TABLE "sprint_bests"`);
    await queryRunner.query(`DROP TABLE "games"`);
  }
}
