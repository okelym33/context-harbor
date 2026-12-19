// Authentication example / 驗證範例：only non-empty usernames are accepted.
export function authenticate(username) {
  return typeof username === 'string' && username.trim().length > 0;
}
