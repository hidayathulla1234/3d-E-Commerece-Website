// Ambient type declaration for Netlify Functions v2 runtime global.
declare namespace Netlify {
  const env: {
    get(key: string): string | undefined;
    has(key: string): boolean;
    toObject(): Record<string, string>;
  };
}
