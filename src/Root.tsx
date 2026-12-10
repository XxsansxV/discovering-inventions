import { Composition } from "remotion";
import { calculateVideoMetadata, VideoComposition } from "./VideoComposition";
import { FiguresSheet } from "./kit/FiguresSheet";
import { AccessoriesSheet } from "./kit/AccessoriesSheet";
import { BackgroundLooksSheet, BackgroundsSheet } from "./kit/BackgroundsSheet";
import { CalloutSheet, CaptionSheet, YearStampSheet } from "./kit/ComponentsSheets";
import { ContactSheet } from "./kit/ContactSheet";
import { FXSheet } from "./kit/FXSheet";
import { calculatePropsSheetMetadata, PropsSheet } from "./kit/PropsSheet";
import { StickmanSheet } from "./kit/StickmanSheet";
import { TransitionsSheet } from "./kit/TransitionsSheet";
import { calculateQASheetMetadata, VideoQASheet } from "./kit/VideoQASheet";
import { boundsSheetSize, PropBoundsSheet } from "./kit/PropBoundsSheet";
import { calculatePropScaleMetadata, PropScaleSheet } from "./kit/PropScaleSheet";
import type { Script } from "./script";
import { LAYOUT } from "./theme";
import demoScriptJson from "../public/videos/kit-demo/script.json";
import wheelScriptJson from "../public/videos/d01-v01-wheel/script.json";

const demoScript = demoScriptJson as unknown as Script;
const wheelScript = wheelScriptJson as unknown as Script;

const SHEET = {
  fps: LAYOUT.fps,
  width: LAYOUT.width,
  height: LAYOUT.height,
} as const;

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Kit-ContactSheet"
        component={ContactSheet}
        durationInFrames={1}
        fps={LAYOUT.fps}
        width={1470}
        height={2490}
      />
      <Composition
        id="Kit-PropScale"
        component={PropScaleSheet}
        durationInFrames={1}
        fps={LAYOUT.fps}
        width={2000}
        height={2000}
        calculateMetadata={calculatePropScaleMetadata}
      />
      <Composition
        id="Kit-PropBounds"
        component={PropBoundsSheet}
        durationInFrames={1}
        fps={LAYOUT.fps}
        {...boundsSheetSize()}
      />
      <Composition
        id="Kit-Props"
        component={PropsSheet}
        durationInFrames={1}
        fps={LAYOUT.fps}
        width={1464}
        height={1660}
        calculateMetadata={calculatePropsSheetMetadata}
      />
      <Composition
        id="Kit-Stickman"
        component={StickmanSheet}
        durationInFrames={1}
        {...SHEET}
      />
      <Composition id="Kit-Figures" component={FiguresSheet} durationInFrames={1} {...SHEET} />
      <Composition
        id="Kit-Accessories"
        component={AccessoriesSheet}
        durationInFrames={1}
        {...SHEET}
      />
      <Composition
        id="Kit-Backgrounds"
        component={BackgroundsSheet}
        durationInFrames={1}
        {...SHEET}
      />
      <Composition
        id="Kit-BackgroundLooks"
        component={BackgroundLooksSheet}
        durationInFrames={1}
        {...SHEET}
      />
      <Composition
        id="Kit-Transitions"
        component={TransitionsSheet}
        durationInFrames={1}
        {...SHEET}
      />
      <Composition id="Kit-FX" component={FXSheet} durationInFrames={1} {...SHEET} />
      <Composition
        id="Kit-Caption"
        component={CaptionSheet}
        durationInFrames={90}
        {...SHEET}
      />
      <Composition
        id="Kit-YearStamp"
        component={YearStampSheet}
        durationInFrames={60}
        {...SHEET}
      />
      <Composition
        id="Kit-Callout"
        component={CalloutSheet}
        durationInFrames={60}
        {...SHEET}
      />
      <Composition
        id="Kit-DemoVideo"
        component={VideoComposition}
        durationInFrames={1200}
        {...SHEET}
        defaultProps={{ script: demoScript }}
        calculateMetadata={calculateVideoMetadata}
      />
      <Composition
        id="Video"
        component={VideoComposition}
        durationInFrames={1404}
        {...SHEET}
        defaultProps={{ script: wheelScript }}
        calculateMetadata={calculateVideoMetadata}
      />
      <Composition
        id="Video-QASheet"
        component={VideoQASheet}
        durationInFrames={1}
        fps={LAYOUT.fps}
        width={1642}
        height={2000}
        defaultProps={{ script: wheelScript, showSafeZones: true }}
        calculateMetadata={calculateQASheetMetadata}
      />
      <Composition
        id="d01-v01-wheel"
        component={VideoComposition}
        durationInFrames={1404}
        {...SHEET}
        defaultProps={{ script: wheelScript }}
        calculateMetadata={calculateVideoMetadata}
      />
    </>
  );
};
