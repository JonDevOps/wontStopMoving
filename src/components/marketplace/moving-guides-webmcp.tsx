'use client';

import { useEffect } from 'react';
import { CONTENT_SIGNAL, MOVING_GUIDES } from '@/lib/agent-discovery';
import { SITE_URL } from '@/lib/seo';

const tool = {
  name: 'get_public_moving_guides',
  description: 'Find official Wont Stop Moving links for marketplace movers, direct services, quotes, and moving FAQs. For search discovery.',
  inputSchema: { type: 'object', additionalProperties: false, properties: {} },
  annotations: { readOnlyHint: true },
  async execute() {
    return {
      content: [{
        type: 'text',
        text: MOVING_GUIDES.map(({ title, path, description }) => `${title}: ${SITE_URL}${path}\n${description}`).join('\n\n'),
      }],
      structuredContent: {
        guides: MOVING_GUIDES.map(({ title, path, description }) => ({ title, url: SITE_URL + path, description })),
        contentSignal: CONTENT_SIGNAL,
      },
    };
  },
};

type ModelContextHost = {
  modelContext?: { registerTool: (definition: typeof tool, options: { signal: AbortSignal }) => Promise<void> | void };
};

export function MovingGuidesWebMcp() {
  useEffect(() => {
    const context = (document as ModelContextHost).modelContext ?? (navigator as ModelContextHost).modelContext;
    if (typeof context?.registerTool !== 'function') return;

    const registration = new AbortController();
    async function register() {
      try {
        await context?.registerTool(tool, { signal: registration.signal });
      } catch (error) {
        if (!registration.signal.aborted) console.warn('Could not register public moving guides:', error);
      }
    }
    void register();
    return () => registration.abort();
  }, []);
  return null;
}
