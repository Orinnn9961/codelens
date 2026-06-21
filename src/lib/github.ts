/**
 * GitHub URL utilities: parse repo URLs and fetch raw file content.
 */

interface ParsedGitHubUrl {
  owner: string;
  repo: string;
  ref: string;
  filePath: string;
}

/**
 * Parse a GitHub file URL into its components.
 * Supports formats:
 *   - https://github.com/owner/repo/blob/ref/path/to/file
 *   - https://github.com/owner/repo/blob/ref/path/to/file#L1-L10
 *   - https://raw.githubusercontent.com/owner/repo/ref/path/to/file
 */
export function parseGitHubUrl(url: string): ParsedGitHubUrl | null {
  // Handle raw.githubusercontent.com URLs
  const rawMatch = url.match(
    /^https?:\/\/raw\.githubusercontent\.com\/([^/]+)\/([^/]+)\/([^/]+)\/(.+)$/i
  );
  if (rawMatch) {
    return {
      owner: rawMatch[1],
      repo: rawMatch[2].replace(/\.git$/, ''),
      ref: rawMatch[3],
      filePath: rawMatch[4],
    };
  }

  // Handle github.com/blob/ URLs
  const blobMatch = url.match(
    /^https?:\/\/github\.com\/([^/]+)\/([^/]+)\/blob\/([^/]+)\/(.+?)(?:#.*)?$/i
  );
  if (blobMatch) {
    return {
      owner: blobMatch[1],
      repo: blobMatch[2].replace(/\.git$/, ''),
      ref: blobMatch[3],
      filePath: blobMatch[4],
    };
  }

  return null;
}

/**
 * Build the raw content URL from parsed components.
 */
export function buildRawUrl(parsed: ParsedGitHubUrl): string {
  return `https://raw.githubusercontent.com/${parsed.owner}/${parsed.repo}/${parsed.ref}/${parsed.filePath}`;
}

/**
 * Extract language hint from the file extension in a GitHub URL.
 */
export function languageFromGitHubUrl(url: string): string | null {
  const path = url.split('?')[0].split('#')[0];
  const ext = path.split('.').pop()?.toLowerCase();
  switch (ext) {
    case 'py':
      return 'python';
    case 'js':
      return 'javascript';
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'java':
      return 'java';
    case 'go':
      return 'go';
    default:
      return null;
  }
}

/**
 * Fetch raw code from a GitHub URL.
 * Returns the code content and detected language.
 */
export async function fetchGitHubCode(url: string): Promise<{ code: string; language: string | null }> {
  const parsed = parseGitHubUrl(url);
  if (!parsed) {
    throw new Error('Invalid GitHub URL. Expected format: https://github.com/owner/repo/blob/ref/path');
  }

  const rawUrl = buildRawUrl(parsed);
  const language = languageFromGitHubUrl(url);

  const response = await fetch(rawUrl, {
    headers: { Accept: 'text/plain' },
  });

  if (!response.ok) {
    throw new Error(
      `Failed to fetch file from GitHub (HTTP ${response.status}). Ensure the repository is public.`
    );
  }

  const code = await response.text();
  return { code, language };
}
