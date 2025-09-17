import type { PageServerLoad } from './$types';
import { getCostAnalysis } from '$lib/server/queries';

export const load: PageServerLoad = async () => {
  const analysis = getCostAnalysis();
  return { analysis };
};
