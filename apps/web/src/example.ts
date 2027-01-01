/** Made-up details only. No real person. */
import type { PiiType } from '@pm/kit';

export const EXAMPLE_TEXT = `Please write a short complaint letter to my bank.

My name is Ravi Kumar. I live at Flat 12, Lotus Apartments, MG Road, Pune 411001. My Aadhaar number is 2345 6789 0124, my phone number is 98765 43210 and my email is ravi.kumar@example.com.

On 3 March, 4,500 rupees was taken from my account by mistake. I want it back.`;

/** What an AI might answer, written only with placeholders from the safe text. */
export function exampleReply(used: { placeholder: string; type: PiiType }[]): string {
  const get = (type: PiiType) => used.find((u) => u.type === type)?.placeholder;
  const name = get('NAME');
  const address = get('ADDRESS');
  const aadhaar = get('AADHAAR');
  const contact = [get('PHONE') && `call me on ${get('PHONE')}`, get('EMAIL') && `write to ${get('EMAIL')}`].filter(Boolean).join(' or ');
  return [
    'Dear Manager,',
    `${name ? `I am ${name}${address ? `, and I live at ${address}` : ''}. ` : ''}On 3 March, 4,500 rupees was taken from my account by mistake. Please return the money and tell me in writing when this is done.`,
    [aadhaar && `My Aadhaar number for your records is ${aadhaar}.`, contact && `You can ${contact}.`].filter(Boolean).join(' '),
    `Yours faithfully,\n${name ?? ''}`,
  ].filter((p) => p.trim()).join('\n\n').trim();
}
