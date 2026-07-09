/**
 * @fileoverview Unit Tests for Input Sanitizer
 *
 * Tests XSS vector blocking, HTML stripping, unicode normalisation,
 * and FIFA-specific domain validators (stadium ID, zone, match ID).
 */

import {
  sanitizeInput,
  stripHtmlTags,
  escapeForDisplay,
  normalizeUnicode,
  validateStadiumId,
  validateZone,
  validateMatchId,
  validateLanguageCode,
} from '../../src/utils/sanitizer';

describe('Sanitizer', () => {

  /* ---- HTML Tag Stripping ---- */

  describe('stripHtmlTags', () => {
    it('should remove script tags and content', () => {
      const input = 'Hello <script>alert("xss")</script> World';
      expect(stripHtmlTags(input)).toBe('Hello  World');
    });

    it('should remove all HTML tags', () => {
      expect(stripHtmlTags('<b>bold</b>')).toBe('bold');
      expect(stripHtmlTags('<a href="evil.com">click</a>')).toBe('click');
      expect(stripHtmlTags('<img src="x" onerror="alert(1)">')).toBe('');
    });

    it('should handle nested tags', () => {
      expect(stripHtmlTags('<div><p><b>text</b></p></div>')).toBe('text');
    });

    it('should preserve text without tags', () => {
      expect(stripHtmlTags('plain text')).toBe('plain text');
    });
  });

  /* ---- HTML Entity Encoding ---- */

  describe('escapeForDisplay', () => {
    it('should encode ampersand', () => {
      expect(escapeForDisplay('a & b')).toBe('a &amp; b');
    });

    it('should encode angle brackets', () => {
      expect(escapeForDisplay('<script>')).toBe('&lt;script&gt;');
    });

    it('should encode quotes', () => {
      expect(escapeForDisplay('"hello"')).toBe('&quot;hello&quot;');
      expect(escapeForDisplay("'hello'")).toBe('&#x27;hello&#x27;');
    });

    it('should encode backticks', () => {
      expect(escapeForDisplay('`code`')).toBe('&#96;code&#96;');
    });

    it('should handle empty string', () => {
      expect(escapeForDisplay('')).toBe('');
    });
  });

  /* ---- Unicode Normalisation ---- */

  describe('normalizeUnicode', () => {
    it('should strip control characters', () => {
      const input = 'Hello\x00\x01\x02World';
      expect(normalizeUnicode(input)).toBe('HelloWorld');
    });

    it('should preserve normal text', () => {
      expect(normalizeUnicode('Normal text 123')).toBe('Normal text 123');
    });

    it('should preserve Unicode text (accents, CJK, etc.)', () => {
      expect(normalizeUnicode('Café résumé')).toBe('Café résumé');
      expect(normalizeUnicode('こんにちは')).toBe('こんにちは');
    });
  });

  /* ---- Main Sanitise Pipeline ---- */

  describe('sanitizeInput', () => {
    it('should apply full sanitisation pipeline', () => {
      const input = '  <script>alert("xss")</script> Hello\x00World  ';
      const result = sanitizeInput(input);

      expect(result).toBe('HelloWorld');
      expect(result).not.toContain('<script>');
      expect(result).not.toContain('\x00');
    });

    it('should truncate at 5000 characters', () => {
      const longInput = 'a'.repeat(6000);
      const result = sanitizeInput(longInput);

      expect(result.length).toBeLessThanOrEqual(5000);
    });

    it('should return empty string for non-string input', () => {
      expect(sanitizeInput(null as unknown as string)).toBe('');
      expect(sanitizeInput(undefined as unknown as string)).toBe('');
      expect(sanitizeInput(42 as unknown as string)).toBe('');
    });

    it('should trim whitespace', () => {
      expect(sanitizeInput('  hello  ')).toBe('hello');
    });
  });

  /* ---- Stadium ID Validator ---- */

  describe('validateStadiumId', () => {
    it('should accept valid FIFA 2026 stadium IDs', () => {
      expect(validateStadiumId('metlife')).toBe(true);
      expect(validateStadiumId('sofi')).toBe(true);
      expect(validateStadiumId('azteca')).toBe(true);
      expect(validateStadiumId('bc_place')).toBe(true);
    });

    it('should reject invalid stadium IDs', () => {
      expect(validateStadiumId('wembley')).toBe(false);
      expect(validateStadiumId('')).toBe(false);
      expect(validateStadiumId('metlife; DROP TABLE')).toBe(false);
    });
  });

  /* ---- Zone Validator ---- */

  describe('validateZone', () => {
    it('should accept valid zone names', () => {
      expect(validateZone('NORTH_STAND')).toBe(true);
      expect(validateZone('VIP_LOUNGE')).toBe(true);
      expect(validateZone('FOOD_COURT_A')).toBe(true);
    });

    it('should reject invalid zone names', () => {
      expect(validateZone('INVALID_ZONE')).toBe(false);
      expect(validateZone('')).toBe(false);
      expect(validateZone('north_stand')).toBe(false); // case-sensitive
    });
  });

  /* ---- Match ID Validator ---- */

  describe('validateMatchId', () => {
    it('should accept valid match IDs', () => {
      expect(validateMatchId('FWC2026-GS-A1')).toBe(true);
      expect(validateMatchId('FWC2026-QF-3')).toBe(true);
      expect(validateMatchId('FWC2026-FINAL')).toBe(true);
    });

    it('should reject invalid match IDs', () => {
      expect(validateMatchId('EURO2024-GS-A1')).toBe(false);
      expect(validateMatchId('')).toBe(false);
      expect(validateMatchId('FWC2026-gs-a1')).toBe(false); // lowercase
    });
  });

  /* ---- Language Code Validator ---- */

  describe('validateLanguageCode', () => {
    it('should accept valid ISO 639-1 codes', () => {
      expect(validateLanguageCode('en')).toBe(true);
      expect(validateLanguageCode('es')).toBe(true);
      expect(validateLanguageCode('ar')).toBe(true);
      expect(validateLanguageCode('ja')).toBe(true);
    });

    it('should reject invalid codes', () => {
      expect(validateLanguageCode('eng')).toBe(false); // too long
      expect(validateLanguageCode('E')).toBe(false);   // too short
      expect(validateLanguageCode('EN')).toBe(false);  // uppercase
      expect(validateLanguageCode('12')).toBe(false);  // numbers
    });
  });
});
