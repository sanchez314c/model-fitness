import type { PageServerLoad } from './$types';
import { getLeaderboard, getProviders, getInsights } from '$lib/server/queries';

export const load: PageServerLoad = async () => {
  const leaderboard = getLeaderboard();
  const providers = getProviders();
  const insights = getInsights();
  return { leaderboard, providers, insights };
};
