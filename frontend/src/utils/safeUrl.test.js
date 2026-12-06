import { describe, it, expect } from 'vitest';
import { safeUrl } from './safeUrl';

describe('safeUrl', () => {
  it('allows http(s) and bare domains', () => {
    expect(safeUrl('https://zoom.us/j/123')).toBe('https://zoom.us/j/123');
    expect(safeUrl('zoom.us/j/123')).toBe('https://zoom.us/j/123');
    expect(safeUrl(': https://meet.google.com/abc')).toBe('https://meet.google.com/abc');
  });
  it('blocks dangerous schemes and empty values', () => {
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeUrl('JaVaScRiPt:alert(1)')).toBeUndefined();
    expect(safeUrl('data:text/html,<script>1</script>')).toBeUndefined();
    expect(safeUrl('')).toBeUndefined();
    expect(safeUrl(null)).toBeUndefined();
  });
});
