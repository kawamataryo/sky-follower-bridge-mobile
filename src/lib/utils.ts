declare const __DEV__: boolean;

export const debugLog = (...messages: [unknown, ...unknown[]]) => {
  if (__DEV__) {
    console.log(...messages);
  }
};

export const isOneSymbol = (str: string) => {
  return /^[^\w\s]$/.test(str);
};

export const wait = (ms: number) => {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
};
