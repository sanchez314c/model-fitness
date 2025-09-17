import type { PageServerLoad } from './$types';
import { getTrends } from '$lib/server/queries';

export const load: PageServerLoad = async () => {
  const trends = getTrends();
  return { trends };
};
