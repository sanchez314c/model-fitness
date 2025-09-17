import type { LayoutServerLoad } from './$types';
import { getProviders } from '$lib/server/queries';
import { PHASES } from '$lib/constants';

export const load: LayoutServerLoad = async () => {
  const providers = getProviders();
  return {
    providers,
    phases: PHASES
  };
};
