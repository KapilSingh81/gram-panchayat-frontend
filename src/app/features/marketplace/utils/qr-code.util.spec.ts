import { describe, expect, it } from 'vitest';
import { generateQrSvg } from './qr-code.util';

describe('generateQrSvg', () => {
  it('generates a valid SVG path with 4-module quiet zone for a UPI payment URI', () => {
    const uri = 'upi://pay?pa=kisanpay@upi&pn=KisanPay%20Gram%20Panchayat&am=450.00&cu=INR&tr=CHK-1700000000000-AB12';
    const qr = generateQrSvg(uri);

    expect(qr.moduleCount).toBeGreaterThanOrEqual(21);
    expect(qr.size).toBe(qr.moduleCount + 8);
    expect(qr.path.length).toBeGreaterThan(0);

    // Top-left finder outer corner at (4, 4) after 4-module quiet zone
    expect(qr.path).toContain('M4,4h1v1h-1z');
    // Top-right finder outer corner at (4 + moduleCount - 1, 4)
    expect(qr.path).toContain(`M${4 + qr.moduleCount - 1},4h1v1h-1z`);
    // Bottom-left finder outer corner at (4, 4 + moduleCount - 1)
    expect(qr.path).toContain(`M4,${4 + qr.moduleCount - 1}h1v1h-1z`);
  });

  it('handles short and long payloads up to Version 10', () => {
    const shortQr = generateQrSvg('HELLO WORLD');
    expect(shortQr.moduleCount).toBe(21);

    const longUri = 'upi://pay?pa=kisanpay@upi&pn=Gram%20Panchayat%20Marketplace&am=99999.00&cu=INR&tr=' + 'X'.repeat(80);
    const longQr = generateQrSvg(longUri);
    expect(longQr.moduleCount).toBeGreaterThanOrEqual(45);
    expect(longQr.size).toBe(longQr.moduleCount + 8);
  });
});
