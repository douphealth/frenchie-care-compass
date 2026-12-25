import { describe, expect, it } from 'vitest';
import { refundLine, sellerLine } from '@/lib/offerTerms';

describe('refund and seller lines', () => {
  it('states a deadline only when the owner has set one', () => {
    expect(refundLine(null)).toBe('Questions or a refund request: info@frenchyfab.com');
    expect(refundLine(14)).toContain('within 14 days');
  });
  it('names a seller only when the owner has set one', () => {
    expect(sellerLine(null)).toBe('');
    expect(sellerLine('Example Name')).toContain('Sold by Example Name');
  });
});
