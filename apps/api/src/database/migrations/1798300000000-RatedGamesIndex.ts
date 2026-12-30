import type { MigrationInterface, QueryRunner } from 'typeorm';

export class RatedGamesIndex1798300000000 implements MigrationInterface {
  name = 'RatedGamesIndex1798300000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE INDEX "IDX_games_rated" ON "games" ("played_at") WHERE "rating_change" IS NOT NULL`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_games_rated"`);
  }
}
