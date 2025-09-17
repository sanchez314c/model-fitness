import type { PageServerLoad } from './$types';
import { getModelDetail, getModelAnalytics } from '$lib/server/queries';
import { getModelMeta } from '$lib/model-registry';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params }) => {
  const detail = getModelDetail(params.id);
  if (!detail) {
    throw error(404, 'Model not found');
  }
  const analytics = getModelAnalytics(params.id);
  const meta = getModelMeta(params.id, detail.model.provider);
  return { detail, analytics, meta };
};
