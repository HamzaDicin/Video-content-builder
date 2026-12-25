import type { ComponentType } from 'react';
import { Composition } from 'remotion';
import { HouseVideo, type Script, type Timing } from './house';

// Every videos/<slug>/ holding a Video.tsx and a timing.json becomes a composition named <slug>.
const code = require.context('../videos', true, /^\.\/[^/]+\/Video\.tsx$/);
const data = require.context('../videos', true, /^\.\/[^/]+\/(script|timing)\.json$/);

export const Root = () => (
  <>
    {code.keys().map((key) => {
      const slug = key.split('/')[1];
      if (!data.keys().includes(`./${slug}/timing.json`)) return null;
      const script = data(`./${slug}/script.json`) as Script;
      const timing = data(`./${slug}/timing.json`) as Timing;
      const { scenes, Setting } = code(key) as { scenes: Record<string, ComponentType>; Setting?: ComponentType };
      const Video = ({ guides }: { guides: boolean }) => <HouseVideo {...{ script, timing, scenes, Setting, guides }} />;
      return (
        <Composition key={slug} id={slug} component={Video} width={1080} height={1920} fps={timing.fps}
          durationInFrames={timing.durationInFrames} defaultProps={{ guides: false }} />
      );
    })}
  </>
);
