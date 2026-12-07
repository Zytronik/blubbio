import type { MigrationInterface, QueryRunner } from 'typeorm';

interface OldRule {
  flat: number;
  perCombo: number;
  perHalfCombo: number;
}

interface OldTable {
  byExtraBubbles: OldRule[];
  perfectClear: number;
  burningClear: number;
}

type Row = [
  rows: number,
  perCombo: number,
  maxRows: number,
  messiness: string,
  droppedMessiness: string,
];

const SIZES = 14;

const PLAIN: Row[] = [
  [0, 50, 4, 'bad', 'regular'],
  [1, 100, 5, 'bad', 'regular'],
  [2, 100, 6, 'regular', 'clean'],
  [2, 100, 6, 'regular', 'clean'],
  [3, 100, 7, 'regular', 'clean'],
  [3, 100, 7, 'clean', 'copyClean'],
  [4, 100, 8, 'clean', 'copyClean'],
  [4, 100, 8, 'clean', 'copyClean'],
  [5, 100, 9, 'clean', 'copyClean'],
  [5, 100, 9, 'copyClean', 'copyClean'],
  [6, 100, 10, 'copyClean', 'copyClean'],
  [6, 100, 10, 'copyClean', 'copyClean'],
  [7, 100, 11, 'copyClean', 'copyClean'],
  [8, 100, 12, 'copyClean', 'copyClean'],
];

const attackRow = ([rows, perCombo, maxRows, messiness, droppedMessiness]: Row): Record<
  string,
  unknown
> => ({
  rows,
  perCombo,
  maxRows,
  messiness,
  droppedMessiness,
});

// Rules version 4's attack table, as ranked starts it: burning clears send twice a plain one's,
// at least a row; a long combo adds at most 4 rows.
const DEFAULT_ATTACK = {
  bySize: PLAIN.map(attackRow),
  burningBySize: PLAIN.map(([rows, perCombo, , ...messiness]) =>
    attackRow([Math.max(1, rows * 2), perCombo * 2, Math.max(1, rows * 2) + 4, ...messiness]),
  ),
  perfectClear: 7,
};

// Cleaner garbage: `regular` keeps two pairs, `bad` one.
const MESSINESS = {
  copyClean: { colors: 4, pairs: 3 },
  clean: { colors: 4, pairs: 3 },
  regular: { colors: 5, pairs: 2 },
  bad: { colors: 6, pairs: 1 },
  worst: { colors: 7, pairs: 0 },
  v1: { colors: 7, pairs: 1 },
};

function sizesOf<T>(old: OldTable, row: (rule: OldRule, size: number) => T): T[] {
  return Array.from({ length: SIZES }, (_, size) => {
    const rule = old.byExtraBubbles[Math.min(size, old.byExtraBubbles.length - 1)];
    return row(rule ?? { flat: 0, perCombo: 0, perHalfCombo: 0 }, size);
  });
}

function plain(rule: OldRule): [number, number] {
  return [rule.flat, rule.perCombo * 100 + rule.perHalfCombo * 50];
}

function rowAt([rows, perCombo]: [number, number], size: number): Record<string, unknown> {
  const [, , , messiness, droppedMessiness] = PLAIN[size] ?? [0, 0, 0, 'regular', 'regular'];
  // Uncapped before, as far as the limits go
  return { rows, perCombo, maxRows: 30, messiness, droppedMessiness };
}

// The same rows as before by clear size, the half combo as 50 %, a burning clear's multiplied
// out; messiness as the default table has it.
function attackFrom(old: OldTable): Record<string, unknown> {
  const burning = ([rows, perCombo]: [number, number]): [number, number] => [
    Math.floor((rows * old.burningClear) / 100),
    Math.floor((perCombo * old.burningClear) / 100),
  ];
  return {
    bySize: sizesOf(old, (rule, size) => rowAt(plain(rule), size)),
    burningBySize: sizesOf(old, (rule, size) => rowAt(burning(plain(rule)), size)),
    perfectClear: old.perfectClear,
  };
}

function scoreFrom(old: OldTable & Record<string, unknown>): Record<string, unknown> {
  const { byExtraBubbles: _byExtraBubbles, burningClear, ...rest } = old;
  return {
    ...rest,
    bySize: sizesOf(old, (rule) => ({ points: rule.flat, perCombo: rule.perCombo })),
    burningBySize: sizesOf(old, (rule) => ({
      points: Math.floor((rule.flat * burningClear) / 100),
      perCombo: Math.floor((rule.perCombo * burningClear) / 100),
    })),
  };
}

function isOld(table: unknown): table is OldTable & Record<string, unknown> {
  return typeof table === 'object' && table !== null && 'byExtraBubbles' in table;
}

// Rules version 4 sends by clear size, with burning rows of its own and the messiness of the
// attack. Every saved version gets the new shape in place: sprint and survival never send, and
// highscore's points stay the same but for what a burning clear adds, so no leaderboard starts a
// new season for that. Then every variant gets a version with the cleaner messiness levels, and
// ranked with the new attack table too, so each starts one new season. Replays keep the old
// shape: rules version 3 plays them.
export class AttackTable1796400000000 implements MigrationInterface {
  name = 'AttackTable1796400000000';

  async up(queryRunner: QueryRunner): Promise<void> {
    const rows: { id: number; settings: Record<string, unknown> }[] = await queryRunner.query(
      `SELECT "id", "settings" FROM "mode_settings"`,
    );
    for (const { id, settings } of rows) {
      const { attack, score } = settings;
      if (!isOld(attack)) continue;
      const converted = {
        ...settings,
        attack: attackFrom(attack),
        score: isOld(score) ? scoreFrom(score) : score,
      };
      await queryRunner.query(`UPDATE "mode_settings" SET "settings" = $1 WHERE "id" = $2`, [
        JSON.stringify(converted),
        id,
      ]);
    }
    await queryRunner.query(
      `INSERT INTO "mode_settings" ("mode", "variant", "settings")
       SELECT "mode", "variant", CASE WHEN "mode" = 'versus' AND "variant" = 'ranked'
         THEN jsonb_set("settings", '{attack}', $2::jsonb) ELSE "settings" END
         || jsonb_build_object('messiness', $1::jsonb)
       FROM (SELECT DISTINCT ON ("mode", "variant") * FROM "mode_settings"
             ORDER BY "mode", "variant", "id" DESC) AS "latest"
       ORDER BY "id"`,
      [JSON.stringify(MESSINESS), JSON.stringify(DEFAULT_ATTACK)],
    );
  }

  // Rules version 3 can't play the new tables; the versions stay, as games may name them.
  async down(): Promise<void> {}
}
