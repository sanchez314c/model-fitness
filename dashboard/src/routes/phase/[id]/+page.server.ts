import type { PageServerLoad } from './$types';
import { getPhaseDetail } from '$lib/server/queries';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
  const phase = parseInt(params.id);
  if (isNaN(phase) || phase < 0 || phase > 11) {
    throw error(404, 'Phase not found');
  }
  const detail = getPhaseDetail(phase);
  if (!detail) {
    throw error(404, 'Phase not found');
  }
  return { detail };
};
