/**
 * Splits an array of items into smaller batches of the specified size.
 *
 * @param items - The array to split into batches
 * @param batchSize - Maximum number of items per batch (must be > 0)
 * @returns An array of batches, where each batch is a sub-array of items
 *
 * @example
 * ```ts
 * splitIntoBatches([1, 2, 3, 4, 5], 2)
 * // => [[1, 2], [3, 4], [5]]
 * ```
 */
export function splitIntoBatches<T>(items: T[], batchSize: number): T[][] {
  if (batchSize <= 0) {
    throw new Error('Batch size must be greater than 0');
  }

  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    batches.push(items.slice(i, i + batchSize));
  }
  return batches;
}

/**
 * Executes an async function with retry logic and exponential backoff.
 *
 * Retry delays follow exponential backoff: 1s, 2s, 4s (base * 2^attempt).
 * All retries are exhausted before the last error is thrown.
 *
 * @param fn - The async function to execute
 * @param maxRetries - Maximum number of retry attempts (default: 3)
 * @param baseDelayMs - Base delay in milliseconds for exponential backoff (default: 1000)
 * @returns The result of the function on success
 * @throws The last error encountered after all retries are exhausted
 *
 * @example
 * ```ts
 * const result = await processWithRetry(() => fetchData(), 3);
 * ```
 */
export async function processWithRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  baseDelayMs: number = 1000,
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error instanceof Error ? error : new Error(String(error));

      if (attempt < maxRetries) {
        const delay = baseDelayMs * Math.pow(2, attempt); // 1s, 2s, 4s
        console.warn(
          `[BatchProcessor] Attempt ${attempt + 1}/${maxRetries + 1} failed: ${lastError.message}. Retrying in ${delay}ms...`,
        );
        await sleep(delay);
      }
    }
  }

  throw lastError ?? new Error('All retries exhausted');
}

/**
 * Promise-based sleep utility.
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
