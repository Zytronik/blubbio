import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Roadmap1796900902772 implements MigrationInterface {
  name = 'Roadmap1796900902772';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "feature_requests" ("id" SERIAL NOT NULL, "author_id" uuid NOT NULL, "title" character varying(80) NOT NULL, "description" character varying(500) NOT NULL, "status" character varying(16) NOT NULL DEFAULT 'open', "shipped_in" character varying(32), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_feature_requests" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_feature_requests_status" ON "feature_requests"  ("status") `,
    );
    await queryRunner.query(
      `CREATE TABLE "feature_votes" ("request_id" integer NOT NULL, "user_id" uuid NOT NULL, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_feature_votes" PRIMARY KEY ("request_id", "user_id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "feature_requests" ADD CONSTRAINT "FK_feature_requests_author" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "feature_votes" ADD CONSTRAINT "FK_feature_votes_request" FOREIGN KEY ("request_id") REFERENCES "feature_requests"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "feature_votes" ADD CONSTRAINT "FK_feature_votes_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "feature_votes" DROP CONSTRAINT "FK_feature_votes_user"`);
    await queryRunner.query(
      `ALTER TABLE "feature_votes" DROP CONSTRAINT "FK_feature_votes_request"`,
    );
    await queryRunner.query(
      `ALTER TABLE "feature_requests" DROP CONSTRAINT "FK_feature_requests_author"`,
    );
    await queryRunner.query(`DROP TABLE "feature_votes"`);
    await queryRunner.query(`DROP INDEX "public"."IDX_feature_requests_status"`);
    await queryRunner.query(`DROP TABLE "feature_requests"`);
  }
}
