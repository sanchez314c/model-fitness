import type { PageServerLoad } from './$types';
import { getAllModels, getCompareData } from '$lib/server/queries';

export const load: PageServerLoad = async ({ url }) => {
  const modelsParam = url.searchParams.get('models');
  const modelIds = modelsParam ? modelsParam.split(',').filter(Boolean) : [];
  const allModels = getAllModels();
  const compareData = modelIds.length > 0 ? getCompareData(modelIds) : null;

  return {
    allModels,
    compareData,
    selectedIds: modelIds
  };
};
