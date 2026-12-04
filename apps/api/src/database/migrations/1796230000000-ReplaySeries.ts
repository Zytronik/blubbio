import type { MigrationInterface, QueryRunner } from 'typeorm';

export class ReplaySeries1796230000000 implements MigrationInterface {
  name = 'ReplaySeries1796230000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "replays" ADD "series_id" uuid`);
    await queryRunner.query(`ALTER TABLE "replays" ADD "series_round" smallint`);
    await queryRunner.query(`CREATE INDEX "IDX_replays_series" ON "replays" ("series_id")`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_replays_series"`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "series_round"`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "series_id"`);
  }
}
