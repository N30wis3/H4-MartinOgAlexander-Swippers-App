import { singleFlight } from '../singleFlight';

test('a call made while one is running joins it', async () => {
  let finish = () => {};
  const work = jest.fn(() => new Promise<void>((resolve) => (finish = resolve)));
  const once = singleFlight(work);

  const first = once();
  const second = once();
  finish();
  await Promise.all([first, second]);
  expect(work).toHaveBeenCalledTimes(1);

  const third = once();
  finish();
  await third;
  expect(work).toHaveBeenCalledTimes(2);
});

test('a failure does not block the next call', async () => {
  const work = jest.fn(async () => {}).mockRejectedValueOnce(new Error('no'));
  const once = singleFlight(work);

  await expect(once()).rejects.toThrow('no');
  await once();
  expect(work).toHaveBeenCalledTimes(2);
});
