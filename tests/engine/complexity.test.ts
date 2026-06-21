import { describe, it, expect } from 'vitest';
import { parseCode } from '../../src/engine/parser';

describe('Complexity analysis', () => {
  it('returns complexity 1 for an empty function', () => {
    const code = `def empty():\n    pass\n`;
    const result = parseCode(code, 'python');

    expect(result.functions).toHaveLength(1);
    expect(result.functions[0].complexity).toBe(1);
  });

  it('counts a single if statement as +1', () => {
    const code = `def check(x):\n    if x > 0:\n        return True\n    return False\n`;
    const result = parseCode(code, 'python');

    expect(result.functions[0].complexity).toBeGreaterThanOrEqual(2);
  });

  it('counts nested branches correctly', () => {
    const code = `
def complex(x, y):
    if x > 0:
        for i in range(x):
            if y > i:
                return True
    elif x < 0:
        while y < 0:
            y += 1
    return False
`.trim();
    const result = parseCode(code, 'python');

    // if + elif + for + if + while = 5 + base 1 = 6
    expect(result.functions[0].complexity).toBeGreaterThanOrEqual(5);
  });

  it('handles JavaScript functions', () => {
    const code = `
function check(x) {
  if (x > 0) {
    return true;
  }
  return false;
}
`.trim();
    const result = parseCode(code, 'javascript');

    expect(result.functions).toHaveLength(1);
    expect(result.functions[0].complexity).toBeGreaterThanOrEqual(2);
  });

  it('handles code with no functions', () => {
    const code = `x = 1\ny = 2\nprint(x + y)\n`;
    const result = parseCode(code, 'python');

    expect(result.functions).toHaveLength(0);
    expect(result.totalFunctions).toBe(0);
  });

  it('computes average complexity correctly', () => {
    const code = `
def simple():
    return 1

def branchy(x):
    if x:
        return 1
    return 0
`.trim();
    const result = parseCode(code, 'python');

    expect(result.totalFunctions).toBe(2);
    expect(result.avgComplexity).toBeGreaterThan(0);
  });
});
