import { parseContent, serializeContent } from '../messageContent';

test('a marked path in the sender own folder is a photo', () => {
  expect(parseContent('[photo]:u1/chat/a.jpg', 'u1')).toEqual({ kind: 'photo', path: 'u1/chat/a.jpg' });
});

test.each([
  '[photo]:u2/chat/a.jpg',
  '[photo]:u1/chat/../x.jpg',
  '[photo]:u1/chat/..',
  '[photo]:https://x.test/a.jpg',
  '[photo]:u1/other/a.jpg',
  '[photo]:u1/chat/a/b.jpg',
  'hi',
])('%s stays plain text', (raw) => {
  expect(parseContent(raw, 'u1')).toEqual({ kind: 'text', text: raw });
});

test('content is serialised back to the stored text', () => {
  expect(serializeContent({ kind: 'photo', path: 'u1/chat/a.jpg' })).toBe('[photo]:u1/chat/a.jpg');
  expect(serializeContent({ kind: 'text', text: 'hi' })).toBe('hi');
});
