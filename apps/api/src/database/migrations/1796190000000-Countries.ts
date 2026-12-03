import type { MigrationInterface, QueryRunner } from 'typeorm';

export class Countries1796190000000 implements MigrationInterface {
  name = 'Countries1796190000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "country" character varying(2)`);
    await queryRunner.query(`ALTER TABLE "sprint_bests" ADD "country" character varying(2)`);
    await queryRunner.query(
      `CREATE INDEX "IDX_sprint_bests_country_time" ON "sprint_bests" ("country", "time_ms", "achieved_at")`,
    );
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_sprint_bests_country_time"`);
    await queryRunner.query(`ALTER TABLE "sprint_bests" DROP COLUMN "country"`);
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "country"`);
  }
}
