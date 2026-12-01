import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ProfileImages1796152000000 implements MigrationInterface {
  name = 'ProfileImages1796152000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "avatar_url" character varying(512)`);
    await queryRunner.query(`ALTER TABLE "users" ADD "banner_url" character varying(512)`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "banner_url"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "avatar_url"`);
  }
}
