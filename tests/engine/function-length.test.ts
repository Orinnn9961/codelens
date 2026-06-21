import { describe, it, expect } from 'vitest';
import { parseCode } from '../../src/engine/parser';
import { analyzeFunctionLength } from '../../src/engine/analyzers/function-length';

describe('Function length analysis', () => {
  it('scores short functions highly', () => {
    const code = [
      'def short():',
      '    return 1',
    ].join('\n');

    const result = parseCode(code, 'python');
    const analysis = analyzeFunctionLength(result);

    expect(analysis.score).toBeGreaterThanOrEqual(95);
  });

  it('penalizes long functions', () => {
    const lines = ['def long():'];
    for (let i = 0; i < 150; i++) {
      lines.push(`    x = ${i}`);
    }
    lines.push('    return x');

    const result = parseCode(lines.join('\n'), 'python');
    const analysis = analyzeFunctionLength(result);

    expect(analysis.score).toBeLessThanOrEqual(50);
  });

  it('handles empty code gracefully', () => {
    const result = parseCode('', 'python');
    const analysis = analyzeFunctionLength(result);

    expect(analysis.score).toBe(100);
    expect(analysis.issues).toHaveLength(0);
  });

  it('detects critical functions (>150 lines)', () => {
    const lines = ['def huge():'];
    for (let i = 0; i < 200; i++) {
      lines.push(`    x = ${i}`);
    }
    lines.push('    return x');

    const result = parseCode(lines.join('\n'), 'python');
    const analysis = analyzeFunctionLength(result);

    const criticalIssues = analysis.issues.filter(i => i.severity === 'critical');
    expect(criticalIssues.length).toBeGreaterThan(0);
  });
});
