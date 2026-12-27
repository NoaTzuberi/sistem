/**
 * Imports the coach's workout-bank spreadsheets (docs/reference/workout-bank/*.xlsx — her own content,
 * gitignored, never committed). DRY RUN by default: parses every sheet, matches the exercise names to the
 * library (read-only) and writes the report to apps/server/data/processed/workout-bank-dry-run.json.
 *
 *   npm run import:workout-bank -w @sistem/server                       (local database, dry run)
 *   npm run import:workout-bank -w @sistem/server -- --allow-remote     (a non-local DEV database)
 *   npm run import:workout-bank -w @sistem/server -- --no-db            (parse only, no matching)
 *   npm run import:workout-bank -w @sistem/server -- --dir <folder>     (another folder of .xlsx files)
 *
 * Production only with BOTH `--env-file .env.prod` and `--allow-remote`. `--apply` (writing draft system
 * templates + missing exercises) is added after the owner approves the preview.
 */
import '../../../config/envFile';
import path from 'node:path';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import mongoose from 'mongoose';
import { config } from '../../../config/env';
import { connectDatabase } from '../../../config/database';
import { Exercise } from '../../exercises/exercise.model';
import { assertSetupDatabase, describeDatabaseUrl } from '../../users/scripts/devDatabaseGuard';
import { readXlsx } from '../import/xlsxReader';
import { estimateMinutes, parseWorkbookSheets, type ParsedWorkout } from '../import/workoutBankSheets';
import { matchName, prepareLibrary, type LibraryExercise, type MatchResult } from '../import/workoutBankMatch';

const DEFAULT_DIR = path.resolve(__dirname, '../../../../../../docs/reference/workout-bank');
const REPORT_FILE = path.resolve(__dirname, '../../../../data/processed/workout-bank-dry-run.json');

function valueAfter(argv: string[], flag: string): string | undefined {
  const index = argv.indexOf(flag);
  return index >= 0 ? argv[index + 1] : undefined;
}

function assertNotProduction(argv: string[]): void {
  const target = describeDatabaseUrl(config.databaseUrl ?? '');
  const looksProd = /prod/i.test(target.databaseName) || /prod/i.test(process.env.SISTEM_ENV_FILE ?? '') || config.nodeEnv === 'production';
  if (looksProd && !(argv.includes('--env-file') && argv.includes('--allow-remote'))) {
    console.error('Refusing to run: this looks like production. Pass BOTH --env-file .env.prod and --allow-remote if you mean it.');
    process.exit(1);
  }
}

interface RowProblem {
  workout: string;
  sheet: string;
  row: number;
  problem: string;
  cell?: string;
}

function rowProblems(workout: ParsedWorkout): RowProblem[] {
  const out: RowProblem[] = [];
  const add = (row: number, problem: string, cell?: string) => out.push({ workout: workout.title, sheet: workout.source.sheet, row, problem, cell });
  for (const row of workout.rows) {
    if (!row.sets) add(row.row, 'sets not understood', row.raw.sets);
    else if (row.sets.min !== row.sets.max) add(row.row, `sets as a range ${row.sets.min}-${row.sets.max}`, row.raw.sets);
    if (!row.target) add(row.row, 'reps / time not understood', row.raw.target);
    else if (row.target.extra) add(row.row, `reps / time extra kept as a note: "${row.target.extra}"`, row.raw.target);
    if (!row.rest) add(row.row, 'rest not understood', row.raw.rest);
    else if (row.rest.extra) add(row.row, `rest extra: "${row.rest.extra}"`, row.raw.rest);
    if (row.sets?.extra) add(row.row, `sets extra: "${row.sets.extra}"`, row.raw.sets);
    for (const part of row.name.parts) {
      if (part.options.some((o) => !o.en)) add(row.row, 'an option has no English name (Hebrew only)', part.label);
    }
  }
  return out;
}

async function loadLibrary(): Promise<LibraryExercise[]> {
  const docs = await Exercise.find({ reviewStatus: { $ne: 'rejected' } })
    .select('name aliases source.originalTitle equipment isPrimaryVariant familyId')
    .lean();
  return docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    aliases: d.aliases ?? [],
    originalTitle: d.source?.originalTitle ?? null,
    equipment: d.equipment ?? [],
    isPrimaryVariant: d.isPrimaryVariant,
    familyId: d.familyId ? String(d.familyId) : null,
  }));
}

async function main() {
  const argv = process.argv.slice(2);
  if (argv.includes('--apply')) {
    console.error('--apply is not available yet: it is added after the owner approves the preview (dry run only).');
    process.exit(1);
  }
  const dir = path.resolve(valueAfter(argv, '--dir') ?? DEFAULT_DIR);
  const files = readdirSync(dir).filter((f) => f.endsWith('.xlsx') && !f.startsWith('~$')).sort();
  if (files.length === 0) {
    console.error(`No .xlsx files in ${dir}.`);
    process.exit(1);
  }

  const workouts = files.flatMap((file) => parseWorkbookSheets(file, readXlsx(readFileSync(path.join(dir, file)))));
  const problems = workouts.flatMap(rowProblems);

  // Every distinct English name, matched once.
  const matches = new Map<string, MatchResult & { usedIn: string[]; he?: string }>();
  const hebrewOnly = new Map<string, string[]>();
  if (!argv.includes('--no-db')) {
    assertNotProduction(argv);
    assertSetupDatabase(argv.includes('--allow-remote'));
    await connectDatabase();
    try {
      const library = prepareLibrary(await loadLibrary());
      console.log(`Library: ${library.items.length} exercises (not rejected).`);
      for (const workout of workouts) {
        for (const row of workout.rows) {
          for (const part of row.name.parts) {
            part.options.forEach((option) => {
              const where = `${workout.title} · row ${row.row}`;
              if (!option.en) {
                const he = option.he ?? part.label;
                hebrewOnly.set(he, [...(hebrewOnly.get(he) ?? []), where]);
                return;
              }
              const existing = matches.get(option.en);
              if (existing) existing.usedIn.push(where);
              else matches.set(option.en, { ...matchName(option.en, library), usedIn: [where], he: option.he });
            });
          }
        }
      }
    } finally {
      await mongoose.disconnect();
    }
  }

  const summary = workouts.map((w) => ({
    title: w.title,
    file: w.source.file,
    sheet: w.source.sheet,
    rows: `${w.source.firstRow}-${w.source.lastRow}`,
    location: w.location,
    homeEquipment: w.homeEquipment ?? null,
    subcategory: w.subcategory,
    level: w.level,
    focus: w.focus,
    equipment: w.equipment,
    circuit: w.circuit ?? null,
    exerciseRows: w.rows.length,
    exercises: w.rows.reduce((n, r) => n + r.name.parts.length, 0),
    estimatedMin: estimateMinutes(w),
    warnings: w.warnings,
  }));

  const byStatus = (status: string) => [...matches.values()].filter((m) => m.status === status);
  const report = {
    generatedAt: new Date().toISOString(),
    files,
    workouts: summary,
    matching: {
      matched: byStatus('matched').map((m) => ({ query: m.query, he: m.he, library: m.best?.name, score: m.best?.score, usedIn: m.usedIn })),
      unsure: byStatus('unsure').map((m) => ({ query: m.query, he: m.he, candidates: m.candidates, usedIn: m.usedIn })),
      create: byStatus('create').map((m) => ({ query: m.query, he: m.he, closest: m.candidates[0], usedIn: m.usedIn })),
      hebrewOnly: [...hebrewOnly.entries()].map(([he, usedIn]) => ({ he, usedIn })),
    },
    problems,
    parsed: workouts,
  };
  mkdirSync(path.dirname(REPORT_FILE), { recursive: true });
  writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));

  console.log(`DRY RUN — ${files.length} files, ${workouts.length} workouts (${workouts.filter((w) => w.subcategory === 'warmup').length} warm-ups).`);
  for (const w of summary) {
    console.log(
      `  ${w.location}${w.homeEquipment ? `/${w.homeEquipment}` : ''} · ${w.subcategory ?? '?'} · ${w.level} · ${w.exercises} ex · ~${w.estimatedMin} min · ${w.title}`,
    );
  }
  if (matches.size || hebrewOnly.size) {
    console.log(
      `Names: ${matches.size} English — ${byStatus('matched').length} matched, ${byStatus('unsure').length} unsure, ${byStatus('create').length} to create; ${hebrewOnly.size} Hebrew-only.`,
    );
  }
  console.log(`Row notes: ${problems.length}. Full report: ${path.relative(process.cwd(), REPORT_FILE)}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
