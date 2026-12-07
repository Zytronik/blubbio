import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UserLastOnline1796390000000 implements MigrationInterface {
  name = 'UserLastOnline1796390000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "last_online_at" TIMESTAMP WITH TIME ZONE`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "last_online_at"`);
  }
}
