import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Bans1796210000000 implements MigrationInterface {
  name = 'Bans1796210000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "banned_at" TIMESTAMP WITH TIME ZONE`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "banned_at"`);
  }
}
