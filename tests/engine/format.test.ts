import { describe, it, expect } from 'vitest';
import { analyzeFormat } from '../../src/engine/analyzers/format';

describe('Format analysis', () => {
  it('scores perfectly formatted code at 100', () => {
    const code = [
      'def hello():',
      '    return "world"',
      '',
    ].join('\n');

    const result = analyzeFormat(code);

    expect(result.score).toBe(100);
  });

  it('detects missing final newline', () => {
    const code = 'def hello():\n    return "world"';

    const result = analyzeFormat(code);

    expect(result.score).toBeLessThan(100);
    expect(result.issues.some(i => i.description.includes('换行符'))).toBe(true);
  });

  it('detects trailing whitespace', () => {
    const code = [
      'def hello():   ',
      '    return "world"',
      '',
    ].join('\n');

    const result = analyzeFormat(code);

    expect(result.score).toBeLessThan(100);
    expect(result.issues.some(i => i.description.includes('空格'))).toBe(true);
  });

  it('detects lines exceeding 120 characters', () => {
    const code = [
      'def hello():',
      '    return "' + 'x'.repeat(130) + '"',
      '',
    ].join('\n');

    const result = analyzeFormat(code);

    expect(result.issues.some(i => i.description.includes('120'))).toBe(true);
  });

  it('handles empty code', () => {
    const result = analyzeFormat('');

    expect(result.score).toBe(100);
    expect(result.issues).toHaveLength(0);
  });
});
