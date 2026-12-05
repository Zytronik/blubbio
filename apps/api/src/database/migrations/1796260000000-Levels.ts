import type { MigrationInterface, QueryRunner } from 'typeorm';

const MOD_IDS = [
  'noLanding',
  'noAimLine',
  'messy',
  'easy',
  'rush',
  'pressure',
  'noHold',
  'shortQueue',
];

interface Row<Settings> {
  id: number;
  mode: string;
  settings: Settings;
}

interface Before {
  refillMessiness: string;
  garbageMessiness: string;
  garbageDelay: number;
}

interface After {
  levels: { messiness: string; garbageDelay: number }[];
}

const ADDED = ['timeLimit', 'score', 'hold', 'levelBy', 'levels', 'mods'];

// Rules version 2: the messiness and the garbage delay move into levels, with what the new modes
// need beside them. Each version plays as before, so it stays the same season. Sprint only has
// refills and versus only garbage, so each keeps the messiness it played with. Games so far
// scored nothing and stayed on the first level.
export class Levels1796260000000 implements MigrationInterface {
  name = 'Levels1796260000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const rows: Row<Before>[] = await queryRunner.query(
      `SELECT "id", "mode", "settings" FROM "mode_settings"`,
    );
    for (const { id, mode, settings } of rows) {
      const { refillMessiness, garbageMessiness, garbageDelay, ...rest } = settings;
      const level = {
        from: 0,
        messiness: mode === 'versus' ? garbageMessiness : refillMessiness,
        garbageDelay,
        pushEvery: null,
        pushRows: 1,
        aimLine: 100,
        landing: 100,
        scoreMultiplier: 100,
      };
      await this.save(queryRunner, id, {
        ...rest,
        timeLimit: null,
        score: null,
        hold: true,
        levelBy: 'time',
        levels: [level],
        mods: Object.fromEntries(MOD_IDS.map((mod) => [mod, null])),
      });
    }
    await queryRunner.query(`UPDATE "games" SET "stats" = "stats" || '{"score": 0, "level": 1}'`);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`UPDATE "games" SET "stats" = "stats" - 'score' - 'level'`);
    const rows: Row<After>[] = await queryRunner.query(
      `SELECT "id", "mode", "settings" FROM "mode_settings"`,
    );
    for (const { id, settings } of rows) {
      const kept = Object.entries(settings).filter(([key]) => !ADDED.includes(key));
      const [first] = settings.levels;
      await this.save(queryRunner, id, {
        ...Object.fromEntries(kept),
        refillMessiness: first?.messiness ?? 'v1',
        garbageMessiness: first?.messiness ?? 'v1',
        garbageDelay: first?.garbageDelay ?? 1000,
      });
    }
  }

  private async save(queryRunner: QueryRunner, id: number, settings: object): Promise<void> {
    await queryRunner.query(`UPDATE "mode_settings" SET "settings" = $1 WHERE "id" = $2`, [
      JSON.stringify(settings),
      id,
    ]);
  }
}
