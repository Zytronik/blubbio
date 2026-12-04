import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Replays1796220000000 implements MigrationInterface {
  name = 'Replays1796220000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "replays" (
        "id" uuid NOT NULL,
        "mode" character varying(16) NOT NULL,
        "rules_version" integer NOT NULL,
        "seed" bigint NOT NULL,
        "settings" jsonb NOT NULL,
        "duration_ms" integer NOT NULL,
        "players" jsonb NOT NULL,
        "handlings" jsonb NOT NULL,
        "inputs" jsonb NOT NULL,
        "played_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_replays" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(`ALTER TABLE "games" ADD "replay_id" uuid`);
    await queryRunner.query(`ALTER TABLE "games" ADD "seat" smallint`);
    await queryRunner.query(`CREATE INDEX "IDX_games_replay" ON "games" ("replay_id")`);
    await queryRunner.query(`
      ALTER TABLE "games" ADD CONSTRAINT "FK_games_replay" FOREIGN KEY ("replay_id")
        REFERENCES "replays"("id") ON DELETE SET NULL ON UPDATE NO ACTION
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "games" DROP CONSTRAINT "FK_games_replay"`);
    await queryRunner.query(`DROP INDEX "IDX_games_replay"`);
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "seat"`);
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "replay_id"`);
    await queryRunner.query(`DROP TABLE "replays"`);
  }
}
