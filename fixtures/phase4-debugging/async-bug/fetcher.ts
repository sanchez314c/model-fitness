/**
 * Fetches data from multiple URLs and returns combined results.
 *
 * BUG: Uses .forEach with an async callback. forEach does NOT await
 * async callbacks - it fires them all and returns immediately.
 * The results array is returned before any fetch completes.
 *
 * The fix is to use Promise.all with .map instead of forEach.
 */

interface FetchResult {
  url: string;
  data: any;
  status: number;
}

async function fetchOne(url: string): Promise<FetchResult> {
  const response = await fetch(url);
  const data = await response.json();
  return {
    url,
    data,
    status: response.status,
  };
}

async function fetchAll(urls: string[]): Promise<FetchResult[]> {
  const results: FetchResult[] = [];

  // BUG: forEach doesn't await async callbacks.
  // Each iteration starts a fetch but doesn't wait for it to complete.
  // The function returns the empty results array immediately.
  urls.forEach(async (url) => {
    try {
      const result = await fetchOne(url);
      results.push(result);
    } catch (error) {
      results.push({
        url,
        data: null,
        status: 0,
      });
    }
  });

  return results;
}

export { fetchAll, fetchOne, FetchResult };
