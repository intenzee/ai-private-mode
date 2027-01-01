/** What the page tells the popup. Never contains any text from the page. */
export interface PageStatus {
  state: 'starting' | 'on' | 'off' | 'no-box' | 'no-send' | 'broken';
  site: string;
}

/** What the popup may ask of the page. Each is answered with the status. */
export type Ask = 'status' | 'turn-on' | 'turn-off';
