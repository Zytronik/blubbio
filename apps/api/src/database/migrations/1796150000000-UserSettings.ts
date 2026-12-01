import type { MigrationInterface, QueryRunner } from 'typeorm';

export class UserSettings1796150000000 implements MigrationInterface {
  name = 'UserSettings1796150000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "settings" jsonb`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "settings"`);
  }
}
