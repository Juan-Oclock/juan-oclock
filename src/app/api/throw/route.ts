import { getCache } from '@vercel/functions';
import { createRelay } from '@/lib/throw-relay.mjs';

export const runtime = 'nodejs';
// A regional inbox lets both devices reach different function instances.
export const preferredRegion = 'sin1';
export const maxDuration = 15;
export const POST = createRelay(getCache({namespace:'juan-throw-v1'}));
