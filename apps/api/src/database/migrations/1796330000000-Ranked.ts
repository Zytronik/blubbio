import type { MigrationInterface, QueryRunner } from 'typeorm';

// Ranked: Glicko-2 ratings, what each ranked match did to them, and the ranked variant of versus,
// starting as a copy of the standard one.
export class Ranked1796330000000 implements MigrationInterface {
  name = 'Ranked1796330000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "ranked_ratings" ("user_id" uuid NOT NULL, "rating" double precision NOT NULL, "deviation" double precision NOT NULL, "volatility" double precision NOT NULL, "played" integer NOT NULL DEFAULT 0, "won" integer NOT NULL DEFAULT 0, "last_played_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_ranked_ratings" PRIMARY KEY ("user_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ranked_ratings_rating" ON "ranked_ratings" ("rating") `,
    );
    await queryRunner.query(
      `ALTER TABLE "ranked_ratings" ADD CONSTRAINT "FK_ranked_ratings_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(`ALTER TABLE "games" ADD "rating_change" integer`);
    await queryRunner.query(
      `
      INSERT INTO "mode_settings" ("mode", "variant", "settings")
      SELECT "mode", 'ranked', "settings" FROM "mode_settings"
      WHERE "mode" = 'versus' AND "variant" = 'standard'
      ORDER BY "id" DESC LIMIT 1
      `,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `DELETE FROM "mode_settings" WHERE "mode" = 'versus' AND "variant" = 'ranked'`,
    );
    await queryRunner.query(`ALTER TABLE "games" DROP COLUMN "rating_change"`);
    await queryRunner.query(
      `ALTER TABLE "ranked_ratings" DROP CONSTRAINT "FK_ranked_ratings_user"`,
    );
    await queryRunner.query(`DROP INDEX "public"."IDX_ranked_ratings_rating"`);
    await queryRunner.query(`DROP TABLE "ranked_ratings"`);
  }
}
