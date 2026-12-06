import type { MigrationInterface, QueryRunner } from 'typeorm';

// How much of the landing bubble shows: off in every mode, a lobby may turn it on. It's only
// drawn, so every version keeps its season; replays show it as their games did, whole.
export class LandingBubble1796370000000 implements MigrationInterface {
  name = 'LandingBubble1796370000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    for (const [table, shown] of [
      ['mode_settings', 0],
      ['replays', 100],
    ] as const) {
      await queryRunner.query(
        `UPDATE "${table}" SET "settings" = "settings" || jsonb_build_object('landingBubble', $1::int) WHERE NOT "settings" ? 'landingBubble'`,
        [shown],
      );
    }
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    for (const table of ['mode_settings', 'replays']) {
      await queryRunner.query(`UPDATE "${table}" SET "settings" = "settings" - 'landingBubble'`);
    }
  }
}
