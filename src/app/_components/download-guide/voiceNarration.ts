import {
  ReelStep,
  STEP_DURATION_MS,
  VoiceGender,
} from "./guideSteps";

export function pickIndianVoice(
  gender: VoiceGender,
  localOnly = false
): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return null;
  }
  const voices = window.speechSynthesis
    .getVoices()
    .filter((v) => !localOnly || v.localService);
  if (!voices.length) return null;

  const isRobotVoice = (name: string) =>
    /compact|espeak|shelley|sandy|flo|kathy|eddy|reed|rocko|fred|albert|junior|grandma|grandpa|trinoids|zarvox|wobble|whisper|bells|boing|bubbles|cellos|organ|superstar|jester|bad news|good news|bahh/i.test(
      name
    );

  const isFemaleName = (name: string) =>
    /tara|veena|neerja|heera|lekha|isha|sangeeta|aditi|raveena|priya|kiran|kavya|vani|ananya|kajal|samantha|victoria|karen|moira|tessa|fiona|kate|serena|martha|aria|jenny|zira|susan|hazel|catherine|linda|nicky|google us english|female|woman/i.test(
      name
    ) && !/rishi|aman|prabhat|\bmale\b/i.test(name);

  const isMaleName = (name: string) =>
    /rishi|aman|prabhat|aarav|arjun|dev|ravi|daniel|alex|david|mark|george|ryan|guy|oliver|thomas|lee|aaron|arthur|gordon|\bmale\b/i.test(
      name
    ) && !/female/i.test(name);

  const isNeuralOrEnhanced = (v: SpeechSynthesisVoice) =>
    /natural|neural|online|google|enhanced|premium|siri/i.test(v.name) ||
    !v.localService;

  const matcher = gender === "female" ? isFemaleName : isMaleName;
  const candidates = voices.filter(
    (v) =>
      v.lang.toLowerCase().startsWith("en") &&
      matcher(v.name) &&
      !isRobotVoice(v.name)
  );

  if (!candidates.length) {
    if (gender === "male") {
      return (
        voices.find(
          (v) => v.lang.toLowerCase().startsWith("en-in") && !isRobotVoice(v.name)
        ) ?? null
      );
    }
    return null;
  }

  candidates.sort((a, b) => {
    const score = (v: SpeechSynthesisVoice) => {
      let s = 0;
      if (isNeuralOrEnhanced(v)) s += 120;
      if (v.lang.toLowerCase().startsWith("en-in")) s += 100;
      if (/google|microsoft.*natural|neerja|prabhat/i.test(v.name)) s += 40;
      return s;
    };
    return score(b) - score(a);
  });

  return candidates[0];
}

export function speakStepNarration(
  step: ReelStep,
  gender: VoiceGender,
  onFinish?: () => void
): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }
  if (!("speechSynthesis" in window)) {
    const fallback = setTimeout(() => onFinish?.(), STEP_DURATION_MS);
    return () => clearTimeout(fallback);
  }
  let cancelled = false;
  let speakTimer: number | null = null;
  let afterTimer: number | null = null;

  const scheduleNext = () => {
    if (cancelled) return;
    afterTimer = window.setTimeout(() => {
      if (!cancelled) onFinish?.();
    }, 450);
  };

  const speakWithVoice = (voice: SpeechSynthesisVoice | null, retried = false) => {
    if (cancelled) return;
    const utterance = new SpeechSynthesisUtterance(step.caption);
    if (voice) {
      utterance.voice = voice;
      utterance.lang = voice.lang;
    } else {
      utterance.lang = gender === "female" ? "en-GB" : "en-IN";
    }
    utterance.rate = 0.98;
    utterance.pitch = 1;
    utterance.onend = scheduleNext;
    utterance.onerror = () => {
      if (cancelled) return;
      if (!retried) {
        const localFallback = pickIndianVoice(gender, true);
        if (localFallback && localFallback.name !== voice?.name) {
          speakWithVoice(localFallback, true);
          return;
        }
      }
      afterTimer = window.setTimeout(() => {
        if (!cancelled) onFinish?.();
      }, STEP_DURATION_MS);
    };
    window.speechSynthesis.speak(utterance);
  };

  window.speechSynthesis.cancel();
  speakTimer = window.setTimeout(() => {
    speakWithVoice(pickIndianVoice(gender));
  }, 45);

  return () => {
    cancelled = true;
    if (speakTimer) window.clearTimeout(speakTimer);
    if (afterTimer) window.clearTimeout(afterTimer);
    window.speechSynthesis.cancel();
  };
}
