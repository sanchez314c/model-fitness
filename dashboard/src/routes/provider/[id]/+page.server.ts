import type { PageServerLoad } from './$types';
import { getProviderDetail } from '$lib/server/queries';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
  const detail = getProviderDetail(params.id);
  if (!detail) {
    throw error(404, 'Provider not found');
  }
  return { detail };
};
