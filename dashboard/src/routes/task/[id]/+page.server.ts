import type { PageServerLoad } from './$types';
import { getTask, getRunsForTask } from '$lib/server/queries';
import { TASK_INFO, PHASE_MAP } from '$lib/constants';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
  const taskId = params.id;
  const task = getTask(taskId);
  if (!task) {
    throw error(404, 'Task not found');
  }

  const runs = getRunsForTask(taskId);
  const taskInfo = TASK_INFO[taskId] ?? null;
  const phaseInfo = PHASE_MAP[task.phase] ?? null;

  return {
    task,
    runs,
    taskInfo,
    phaseInfo
  };
};
