import type { MigrationInterface, QueryRunner } from 'typeorm';

// A replay becomes a whole match: its rounds, and the rounds each seat won. Every replay so far
// is one round; its winner is the seat of a won game, or the other seat of the one lost game.
export class MatchReplays1796230000000 implements MigrationInterface {
  name = 'MatchReplays1796230000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "replays" ADD "wins" jsonb`);
    await queryRunner.query(`ALTER TABLE "replays" ADD "rounds" jsonb`);
    await queryRunner.query(`
      WITH "winners" AS (
        SELECT "replays"."id", COALESCE(
          (SELECT min("seat") FROM "games" WHERE "replay_id" = "replays"."id" AND "status" = 'won'),
          (SELECT CASE WHEN count(*) = 1 AND jsonb_array_length("replays"."players") = 2
             THEN 1 - min("seat") END
           FROM "games" WHERE "replay_id" = "replays"."id" AND "status" = 'lost')
        ) AS "winner"
        FROM "replays"
      )
      UPDATE "replays" SET
        "rounds" = jsonb_build_array(jsonb_build_object(
          'seed', "replays"."seed",
          'duration', "replays"."duration_ms",
          'winner', "winners"."winner",
          'handlings', "replays"."handlings",
          'inputs', "replays"."inputs")),
        "wins" = (
          SELECT jsonb_agg(CASE WHEN "seat" = "winners"."winner" THEN 1 ELSE 0 END ORDER BY "seat")
          FROM generate_series(0, jsonb_array_length("replays"."players") - 1) AS "seat")
      FROM "winners" WHERE "winners"."id" = "replays"."id"
    `);
    await queryRunner.query(`ALTER TABLE "replays" ALTER COLUMN "wins" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "replays" ALTER COLUMN "rounds" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "seed"`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "handlings"`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "inputs"`);
  }

  // Keeps only each match's first round.
  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "replays" ADD "seed" bigint`);
    await queryRunner.query(`ALTER TABLE "replays" ADD "handlings" jsonb`);
    await queryRunner.query(`ALTER TABLE "replays" ADD "inputs" jsonb`);
    await queryRunner.query(`
      UPDATE "replays" SET
        "seed" = ("rounds"->0->>'seed')::bigint,
        "duration_ms" = ("rounds"->0->>'duration')::integer,
        "handlings" = "rounds"->0->'handlings',
        "inputs" = "rounds"->0->'inputs'
    `);
    await queryRunner.query(`ALTER TABLE "replays" ALTER COLUMN "seed" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "replays" ALTER COLUMN "handlings" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "replays" ALTER COLUMN "inputs" SET NOT NULL`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "rounds"`);
    await queryRunner.query(`ALTER TABLE "replays" DROP COLUMN "wins"`);
  }
}
