import type { SupabaseClient } from '@supabase/supabase-js';

export type Call = { table: string; steps: [string, ...unknown[]][] };
export type Result = { data?: unknown; error?: unknown };

/**
 * A stand-in for the Supabase query builder. Every query is recorded, and
 * answered by `respond` when it is awaited.
 */
export function fakeClient(respond: (call: Call) => Result) {
  const calls: Call[] = [];
  const client = {
    from(table: string) {
      const call: Call = { table, steps: [] };
      calls.push(call);
      const builder: unknown = new Proxy(
        {},
        {
          get(_target, name: string) {
            if (name === 'then') {
              return (resolve: (r: Result) => unknown, reject: (e: unknown) => unknown) =>
                Promise.resolve()
                  .then(() => ({ data: null, error: null, ...respond(call) }))
                  .then(resolve, reject);
            }
            return (...args: unknown[]) => {
              call.steps.push([name, ...args]);
              return builder;
            };
          },
        },
      );
      return builder;
    },
  };
  return { client: client as unknown as SupabaseClient, calls };
}

/** The arguments of the first step with this name. */
export function step(call: Call, name: string): unknown[] | undefined {
  return call.steps.find(([n]) => n === name)?.slice(1);
}
