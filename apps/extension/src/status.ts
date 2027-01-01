/** What the page tells the popup. Never contains any text from the page. */
export interface PageStatus {
  state: 'starting' | 'on' | 'no-box' | 'no-send' | 'broken';
  site: string;
}
