/** Runs `worker` over `items` with at most `limit` in flight, keeping order. */
export async function mapWithConcurrency<Item, Result>(
    items: Item[],
    limit: number,
    worker: (item: Item, index: number) => Promise<Result>,
): Promise<Result[]> {
    const results = Array.from({ length: items.length }) as Result[];
    let next = 0;

    const runners = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
        while (next < items.length) {
            const index = next++;
            results[index] = await worker(items[index], index);
        }
    });

    await Promise.all(runners);
    return results;
}
