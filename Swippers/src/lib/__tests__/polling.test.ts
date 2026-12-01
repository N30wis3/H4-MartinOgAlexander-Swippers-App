import { startPolling } from '../polling';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

function setup(initial = 'active') {
  let listener: (state: string) => void = () => {};
  const remove = jest.fn();
  const refresh = jest.fn();
  const stop = startPolling(refresh, {
    currentState: initial,
    addEventListener: (_type: 'change', callback: (state: string) => void) => {
      listener = callback;
      return { remove };
    },
  });
  return { refresh, stop, remove, change: (state: string) => listener(state) };
}

test('refreshes at once and then every three seconds', () => {
  const { refresh } = setup();
  expect(refresh).toHaveBeenCalledTimes(1);
  jest.advanceTimersByTime(6000);
  expect(refresh).toHaveBeenCalledTimes(3);
});

test('pauses in the background and catches up on return', () => {
  const { refresh, change } = setup();
  change('background');
  jest.advanceTimersByTime(9000);
  expect(refresh).toHaveBeenCalledTimes(1);

  change('active');
  expect(refresh).toHaveBeenCalledTimes(2);
  jest.advanceTimersByTime(3000);
  expect(refresh).toHaveBeenCalledTimes(3);
});

test('stopping ends the checks', () => {
  const { refresh, stop, remove } = setup();
  stop();
  jest.advanceTimersByTime(9000);
  expect(refresh).toHaveBeenCalledTimes(1);
  expect(remove).toHaveBeenCalled();
});
