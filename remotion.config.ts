import { Config } from '@remotion/cli/config';

Config.setEntryPoint('src/index.ts');
// Each video keeps its audio beside its code: videos/<slug>/voice.mp3
Config.setPublicDir('videos');
Config.setOverwriteOutput(true);
