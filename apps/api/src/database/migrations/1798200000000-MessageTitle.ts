import type { MigrationInterface, QueryRunner } from 'typeorm';

// Messages sent before they had a title keep the one every toast showed for them.
export class MessageTitle1798200000000 implements MigrationInterface {
  name = 'MessageTitle1798200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "messages" ADD "title" character varying(60) NOT NULL DEFAULT 'Message from the blubb.io team'`,
    );
    await queryRunner.query(`ALTER TABLE "messages" ALTER COLUMN "title" DROP DEFAULT`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "messages" DROP COLUMN "title"`);
  }
}
