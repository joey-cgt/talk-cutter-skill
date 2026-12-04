import React from 'react';
import { Audio, Sequence, interpolate, staticFile, useVideoConfig } from 'remotion';
import type { SfxCueItem } from '../types/plan';

interface SfxTrackProps {
  cues: SfxCueItem[];
}

export const SfxTrack: React.FC<SfxTrackProps> = ({ cues }) => {
  const { fps, durationInFrames } = useVideoConfig();

  if (!cues || cues.length === 0) {
    return null;
  }

  return (
    <>
      {cues.map((cue) => {
        if (!cue.src || cue.src.trim().length === 0) {
          return null;
        }

        const playbackRate = cue.playbackRate ?? 1.0;
        const baseVolume = Math.max(0, Math.min(1.5, cue.volume ?? 0.38));
        const peakOffset =
          cue.alignMode === 'peak' && cue.peakOffsetSec && cue.peakOffsetSec > 0
            ? cue.peakOffsetSec / playbackRate
            : 0;

        const rawStartSec = cue.atSec - peakOffset;
        const startFrame = rawStartSec >= 0 ? Math.round(rawStartSec * fps) : 0;
        const trimHeadFrames = rawStartSec < 0 ? Math.round(-rawStartSec * fps) : 0;

        if (startFrame >= durationInFrames) {
          return null;
        }

        const remainingFrames = durationInFrames - startFrame;
        const maxFrames =
          cue.maxDurationSec && cue.maxDurationSec > 0
            ? Math.max(1, Math.round(cue.maxDurationSec * fps))
            : remainingFrames;
        const seqDuration = Math.min(remainingFrames, maxFrames);

        if (seqDuration <= 0) {
          return null;
        }

        const needsFadeOut = Boolean(cue.maxDurationSec) || startFrame + seqDuration >= durationInFrames;
        const fadeOutFrames = Math.min(Math.max(2, Math.round(0.08 * fps)), Math.floor(seqDuration / 2));
        const fadeInFrames = trimHeadFrames > 0 ? Math.min(2, Math.floor(seqDuration / 2)) : 0;

        return (
          <Sequence
            key={cue.id}
            from={startFrame}
            durationInFrames={seqDuration}
            name={`SFX: ${cue.sfxId || cue.id}`}
          >
            <Audio
              src={staticFile(cue.src)}
              startFrom={trimHeadFrames}
              playbackRate={playbackRate}
              volume={(localFrame) => {
                let env = 1.0;
                if (fadeInFrames > 0 && localFrame < fadeInFrames) {
                  env *= interpolate(localFrame, [0, fadeInFrames], [0, 1], {
                    extrapolateLeft: 'clamp',
                    extrapolateRight: 'clamp',
                  });
                }
                if (needsFadeOut && fadeOutFrames > 0 && localFrame > seqDuration - fadeOutFrames) {
                  env *= interpolate(
                    localFrame,
                    [seqDuration - fadeOutFrames, seqDuration],
                    [1, 0],
                    {
                      extrapolateLeft: 'clamp',
                      extrapolateRight: 'clamp',
                    }
                  );
                }
                return baseVolume * env;
              }}
            />
          </Sequence>
        );
      })}
    </>
  );
};
