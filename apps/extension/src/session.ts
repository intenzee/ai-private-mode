/** Keeps one vault per conversation, in this tab's memory only. Closing or reloading the tab forgets them. */
import { createVault, type Detection, type PiiType, type ProtectResult, type RestoreResult, type Vault, type VaultEntry } from '@pm/kit';
import { PLACEHOLDER } from './hide.ts';

export class Session {
  private vaults = new Map<string, Vault>();
  private vault: Vault = createVault();
  private id: string | null = null;
  private sent = false;
  /** Chats where the person turned hiding off. In memory only, so a reload turns it on again. */
  private offIn = new WeakSet<Vault>();
  /** Goes up whenever remembered results stop being valid. */
  version = 0;

  /** Call with the conversation in the address bar. Returns true if the conversation changed. */
  visit(id: string | null): boolean {
    if (id === this.id) return false;
    const sameChat = this.id === null && id !== null && this.sent && !this.vaults.has(id);
    if (!sameChat) this.vault = (id !== null && this.vaults.get(id)) || createVault();
    if (id !== null) this.vaults.set(id, this.vault);
    this.id = id;
    this.sent = false;
    this.version++;
    return !sameChat;
  }

  /** A message is leaving. If a new chat gets its address next, it is this same chat. */
  markSent(): void { this.sent = true; }
  get hasSent(): boolean { return this.sent; }

  /** A new chat was started without the address changing. */
  startOver(): void {
    this.vault = createVault();
    this.sent = false;
    this.version++;
  }

  get off(): boolean { return this.offIn.has(this.vault); }
  turn(on: boolean): void {
    if (on) this.offIn.delete(this.vault); else this.offIn.add(this.vault);
    this.version++;
  }

  entries(): VaultEntry[] { return this.vault.entries(); }

  /**
   * After a reload the chat can still show [NAME-1] from before. Using that label again for
   * another value would mix two people up, so the vault is told to skip labels already on the page.
   */
  reserve(pageText: string): void {
    const labels = pageText.match(PLACEHOLDER);
    if (labels) this.vault.protect([...new Set(labels)].join(' ').toUpperCase(), []);
  }

  /** What `protect` would give, without remembering anything. */
  preview(text: string, pieces: Detection[]): ProtectResult {
    return createVault(this.vault.snapshot()).protect(text, pieces);
  }

  /** Tells which values count as the same one, such as a phone number with and without +91. Remembers nothing. */
  matcher(): (type: PiiType, value: string) => string {
    const scratch = createVault(this.vault.snapshot());
    return (type, value) => scratch.placeholderFor(type, value);
  }

  protect(text: string, pieces: Detection[]): ProtectResult {
    this.version++;
    return this.vault.protect(text, pieces);
  }

  restore(text: string): RestoreResult { return this.vault.restore(text); }
}
