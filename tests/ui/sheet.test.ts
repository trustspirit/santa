import { afterEach, describe, expect, it, vi } from 'vitest';
import { openSheet } from '../../src/ui/sheet';

const popstate = () => window.dispatchEvent(new PopStateEvent('popstate'));

afterEach(() => { vi.restoreAllMocks(); document.body.innerHTML = ''; });

describe('bottom sheet history', () => {
  it('goes back only once when close is called repeatedly before popstate arrives', () => {
    const back = vi.spyOn(history, 'back').mockImplementation(() => {});
    const sheet = openSheet(document.createElement('div'));
    sheet.close();
    sheet.close();
    expect(back).toHaveBeenCalledTimes(1);
    popstate();
  });

  it('closes only the top sheet on back', () => {
    vi.spyOn(history, 'back').mockImplementation(() => {});
    const closedA = vi.fn(), closedB = vi.fn();
    openSheet(document.createElement('div'), { onClose: closedA });
    openSheet(document.createElement('div'), { onClose: closedB });
    popstate();
    expect(closedB).toHaveBeenCalledTimes(1);
    expect(closedA).not.toHaveBeenCalled();
    popstate();
    expect(closedA).toHaveBeenCalledTimes(1);
  });
});
