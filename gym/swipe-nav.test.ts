import { afterEach, describe, expect, it, vi } from 'vitest';
import { pushLayerEntry, swipesThroughHistory } from './swipe-nav';

const IPHONE = { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15', platform: 'iPhone', maxTouchPoints: 5 };
const IPAD = { userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15', platform: 'MacIntel', maxTouchPoints: 5 };
const MAC = { ...IPAD, maxTouchPoints: 0 };
const ANDROID = { userAgent: 'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0 Mobile', platform: 'Linux armv81', maxTouchPoints: 5 };

describe('swipes through history', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('knows the devices whose edge swipe goes back and forward', () => {
    expect([IPHONE, IPAD, MAC, ANDROID].map(swipesThroughHistory)).toEqual([true, true, false, false]);
  });

  it('leaves no entry for the swipe to bring back on iPhone, and keeps it for the «back» of Android', () => {
    const pushState = vi.fn();
    vi.stubGlobal('history', { pushState });
    vi.stubGlobal('navigator', IPHONE);
    pushLayerEntry('games');
    expect(pushState).not.toHaveBeenCalled();
    vi.stubGlobal('navigator', ANDROID);
    pushLayerEntry('games');
    expect(pushState).toHaveBeenCalledWith({ games: true }, '');
  });
});
