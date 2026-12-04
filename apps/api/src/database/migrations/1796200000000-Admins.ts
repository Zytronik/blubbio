import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Admins1796200000000 implements MigrationInterface {
  name = 'Admins1796200000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "role" character varying(5) NOT NULL DEFAULT 'user'`,
    );
    await queryRunner.query(
      `UPDATE "users" SET "role" = 'admin' WHERE "username_key" = 'zytronik'`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "role"`);
  }
}
