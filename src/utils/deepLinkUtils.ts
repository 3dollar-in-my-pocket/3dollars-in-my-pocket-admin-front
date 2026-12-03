export const fillDeepLinkPath = (path: string, params: Record<string, string>): string => {
  const isBrowser = path.startsWith('/browser?');
  return path.replace(/\{\{(\w+)\}\}/g, (_, key: string) => {
    const value = params[key];
    return isBrowser && key === 'url' ? encodeURIComponent(value) : value;
  });
};
