/** Spoken instructions through a German voice installed on this computer. */
const germanVoice = () =>
  typeof speechSynthesis === 'undefined'
    ? undefined
    : // Local voices only: network voices would send the text to an outside service.
      speechSynthesis.getVoices().find((v) => v.localService && v.lang.startsWith('de'));

export const canSpeak = () => germanVoice() !== undefined;

/** The browser loads its voices late; this says when to ask again. */
export function onVoicesChanged(listener: () => void) {
  if (typeof speechSynthesis === 'undefined') return () => {};
  speechSynthesis.addEventListener('voiceschanged', listener);
  return () => speechSynthesis.removeEventListener('voiceschanged', listener);
}

export function speakGerman(text: string) {
  const voice = germanVoice();
  if (!voice) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = voice;
  utterance.lang = voice.lang;
  speechSynthesis.cancel();
  speechSynthesis.speak(utterance);
}
