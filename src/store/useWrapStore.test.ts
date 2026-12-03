import { beforeEach, describe, expect, it } from 'vitest';
import { useWrapStore } from './useWrapStore';
import type { WrapProject } from '../schema/wrap.schema';

function makeProject(source: string): WrapProject {
  return {
    id: `${source.toLowerCase()}-wrap`,
    title: `${source} Wrapped`,
    themeId: 'spotify-2027-acid',
    slides: [
      {
        id: `${source}-hero`,
        type: 'hero',
        durationMs: 5000,
        kicker: `${source} wrap`,
        badge: source,
        title: `${source} year`,
        subtitle: `Highlights from ${source}`,
      },
      {
        id: `${source}-stat`,
        type: 'big-stat',
        durationMs: 5500,
        value: 42,
        unit: 'items',
        label: `${source} highlights`,
      },
      {
        id: `${source}-summary`,
        type: 'summary',
        durationMs: 7500,
        title: `${source} summary`,
        handle: source,
        stats: [
          { label: `${source} total`, value: '42' },
          { label: `${source} streak`, value: '12' },
        ],
      },
    ],
  };
}

describe('useWrapStore source fusion', () => {
  beforeEach(() => {
    useWrapStore.setState({
      project: makeProject('GitHub'),
      past: [],
      future: [],
      fusionSources: [],
      pastFusionSources: [],
      futureFusionSources: [],
      importTarget: 'replace',
    });
  });

  it('records a merge as one undoable change and restores source labels on redo', () => {
    const initialProject = useWrapStore.getState().project;
    useWrapStore.getState().mergeIncomingProject(makeProject('Spotify'), 'Spotify');

    const mergedProject = useWrapStore.getState().project;
    expect(useWrapStore.getState().past).toHaveLength(1);
    expect(useWrapStore.getState().fusionSources).toEqual(['GitHub', 'Spotify']);

    useWrapStore.getState().undo();
    expect(useWrapStore.getState().project).toEqual(initialProject);
    expect(useWrapStore.getState().fusionSources).toEqual([]);
    expect(useWrapStore.getState().future).toHaveLength(1);

    useWrapStore.getState().redo();
    expect(useWrapStore.getState().project).toEqual(mergedProject);
    expect(useWrapStore.getState().fusionSources).toEqual(['GitHub', 'Spotify']);
  });
});
