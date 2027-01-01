/**
 * Automatic (the default) or "ask me first". This one yes or no is the only thing the extension
 * ever stores. Private details are never stored.
 */
export const ASK = 'ask';

/** Returns a function that says whether to show the card. If the choice cannot be read, it asks. */
export function followMode(): () => Promise<boolean> {
  let ask: Promise<boolean>;
  try {
    ask = chrome.storage.local.get(ASK).then((v) => v[ASK] === true, () => true);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes[ASK]) ask = Promise.resolve(changes[ASK].newValue === true);
    });
  } catch { ask = Promise.resolve(true); }
  return () => ask;
}
