import type { PageServerLoad } from './$types';
import { getRun } from '$lib/server/queries';
import { TASK_INFO, PHASE_MAP } from '$lib/constants';
import { error } from '@sveltejs/kit';
import { readFileSync, existsSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';
import type { TranscriptTurn } from '$lib/types';

const __dirname = dirname(fileURLToPath(import.meta.url));
const TRANSCRIPTS_DIR = resolve(__dirname, '..', '..', '..', '..', '..', '..', 'transcripts');

export const load: PageServerLoad = async ({ params }) => {
  const runId = params.id;
  const run = getRun(runId);
  if (!run) {
    throw error(404, 'Run not found');
  }

  const taskInfo = TASK_INFO[run.task_id] ?? null;
  const phaseInfo = PHASE_MAP[run.task_phase] ?? null;

  let transcript: TranscriptTurn[] = [];
  let transcriptError: string | null = null;

  if (run.transcript_path) {
    // transcript_path may be relative or just a filename
    const candidates = [
      resolve(TRANSCRIPTS_DIR, run.transcript_path),
      resolve(TRANSCRIPTS_DIR, '..', run.transcript_path),
      run.transcript_path
    ];

    let found = false;
    for (const candidate of candidates) {
      if (existsSync(candidate)) {
        try {
          const raw = readFileSync(candidate, 'utf-8');
          const lines = raw.trim().split('\n').filter(l => l.trim());
          transcript = lines.map(line => JSON.parse(line) as TranscriptTurn);
          found = true;
        } catch (e) {
          transcriptError = `Failed to parse transcript: ${e instanceof Error ? e.message : String(e)}`;
        }
        break;
      }
    }

    if (!found && !transcriptError) {
      transcriptError = 'Transcript file not found';
    }
  } else {
    transcriptError = 'No transcript path recorded for this run';
  }

  return {
    run,
    taskInfo,
    phaseInfo,
    transcript,
    transcriptError
  };
};
