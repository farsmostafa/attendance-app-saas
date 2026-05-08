export function setCorsHeaders(res: { setHeader: (key: string, value: string) => void }): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, x-platform');
}

export function handleOptions(res: {
  setHeader: (key: string, value: string) => void;
  end: () => void;
}): void {
  setCorsHeaders(res);
  res.setHeader('Access-Control-Max-Age', '86400');
  res.end();
}
