import type { PageServerLoad } from './$types';
import { getInsights } from '$lib/server/queries';

export const load: PageServerLoad = async () => {
  const insights = getInsights();
  return { insights };
};
