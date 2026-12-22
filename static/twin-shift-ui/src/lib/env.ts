export interface AppEnv {
  isForgeIframe: boolean;
  mode: string;
}

export function getAppEnv(): AppEnv {
  const isForgeIframe =
    typeof window !== 'undefined' &&
    window.parent !== window &&
    document.referrer.includes('atlassian');

  return {
    isForgeIframe,
    mode: import.meta.env.MODE,
  };
}
