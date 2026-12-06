import type { MigrationInterface, QueryRunner } from 'typeorm';

// When a player first got a rank of their own: an unranked player shows where they're probably
// at only after that. Those ranked now were ranked by their last match.
export class FirstRanked1796340000000 implements MigrationInterface {
  name = 'FirstRanked1796340000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "ranked_ratings" ADD "first_ranked_at" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(
      `UPDATE "ranked_ratings" SET "first_ranked_at" = "last_played_at" WHERE "deviation" < 200`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "ranked_ratings" DROP COLUMN "first_ranked_at"`);
  }
}
