import type { MigrationInterface, QueryRunner } from 'typeorm';

// The channel: friend requests and friendships, and the news of top leaderboard results.
export class Channel1796310000000 implements MigrationInterface {
  name = 'Channel1796310000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "friendships" (
        "requester_id" uuid NOT NULL,
        "addressee_id" uuid NOT NULL,
        "accepted_at" TIMESTAMP WITH TIME ZONE,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_friendships" PRIMARY KEY ("requester_id", "addressee_id"),
        CONSTRAINT "FK_friendships_requester" FOREIGN KEY ("requester_id")
          REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_friendships_addressee" FOREIGN KEY ("addressee_id")
          REFERENCES "users"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_friendships_addressee" ON "friendships" ("addressee_id")`,
    );
    await queryRunner.query(`
      CREATE TABLE "news" (
        "id" SERIAL NOT NULL,
        "user_id" uuid NOT NULL,
        "mode" character varying(16) NOT NULL,
        "settings_id" integer NOT NULL,
        "rank" integer NOT NULL,
        "result" integer NOT NULL,
        "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "PK_news" PRIMARY KEY ("id"),
        CONSTRAINT "FK_news_user" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE,
        CONSTRAINT "FK_news_settings" FOREIGN KEY ("settings_id")
          REFERENCES "mode_settings"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`CREATE INDEX "IDX_news_created" ON "news" ("created_at")`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_news_created"`);
    await queryRunner.query(`DROP TABLE "news"`);
    await queryRunner.query(`DROP INDEX "IDX_friendships_addressee"`);
    await queryRunner.query(`DROP TABLE "friendships"`);
  }
}
