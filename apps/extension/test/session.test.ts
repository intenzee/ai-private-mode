import { describe, expect, it } from 'vitest';
import { adapterFor } from '../src/adapters.ts';
import { Session } from '../src/session.ts';

const mail = (value: string) => [{ type: 'EMAIL' as const, start: 0, end: value.length, value, confidence: 1, source: 'test' }];
const hide = (s: Session, value: string) => s.protect(value, mail(value)).text;

describe('one vault per chat', () => {
  it('keeps the vault when a new chat gets its address, and only then', () => {
    const s = new Session();
    expect(hide(s, 'a@example.com')).toBe('[EMAIL-1]');
    s.markSent();
    expect(s.visit('one')).toBe(false);
    expect(s.restore('[EMAIL-1]').text).toBe('a@example.com');
    s.visit(null);
    expect(s.entries()).toEqual([]);
    expect(hide(s, 'b@example.com')).toBe('[EMAIL-1]');
    // Nothing was sent, so opening another chat is not the same chat.
    s.visit('two');
    expect(s.entries()).toEqual([]);
    s.visit('one');
    expect(s.restore('[EMAIL-1]').text).toBe('a@example.com');
  });
  it('never reuses a label that is already on the page', () => {
    const s = new Session();
    s.reserve('Dear [EMAIL-1], your [phone-2] is noted');
    expect(hide(s, 'a@example.com')).toBe('[EMAIL-2]');
    expect(s.restore('[EMAIL-1] and [EMAIL-2]')).toMatchObject({ text: '[EMAIL-1] and a@example.com', unknown: ['[EMAIL-1]'] });
  });
  it('previews without remembering', () => {
    const s = new Session();
    expect(s.preview('a@example.com', mail('a@example.com')).text).toBe('[EMAIL-1]');
    expect(s.entries()).toEqual([]);
  });
});

describe('chat addresses', () => {
  it.each([
    ['chatgpt.com', '/', null], ['chatgpt.com', '/c/abc', 'abc'], ['chatgpt.com', '/g/g-1/c/abc', 'abc'], ['chatgpt.com', '/c/WEB:temp', null],
    ['gemini.google.com', '/app', null], ['gemini.google.com', '/app/abc', 'abc'], ['gemini.google.com', '/u/1/app/abc', 'abc'],
    ['claude.ai', '/new', null], ['claude.ai', '/chat/abc', 'abc'],
  ])('%s%s', (host, path, id) => {
    expect(adapterFor(host)!.conversationId(new URL(`https://${host}${path}`))).toBe(id);
  });
  it('knows no other site', () => expect(adapterFor('example.com')).toBeNull());
});

describe('pages that should have a message box', () => {
  it.each([
    ['chatgpt.com', '/', true], ['chatgpt.com', '/c/abc', true], ['chatgpt.com', '/g/g-1/project', true], ['chatgpt.com', '/gpts', false], ['chatgpt.com', '/library', false],
    ['gemini.google.com', '/app', true], ['gemini.google.com', '/u/1/app/abc', true], ['gemini.google.com', '/gems/view', false],
    ['claude.ai', '/new', true], ['claude.ai', '/chat/abc', true], ['claude.ai', '/project/abc', true], ['claude.ai', '/projects', false], ['claude.ai', '/artifacts', false], ['claude.ai', '/settings/profile', false],
  ])('%s%s: %s', (host, path, yes) => expect(adapterFor(host)!.isChat(new URL(`https://${host}${path}`))).toBe(yes));
});
