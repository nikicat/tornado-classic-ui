export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// Returns what the first successful call of fn resolves to, calling it at most `attempts` times.
// Waits delayMs before the first call and doubles the wait before each retry.
// Errors with the last call's error when every call fails.
export async function retry(fn, { attempts = 5, delayMs = 200 } = {}) {
  for (let attempt = 1; ; attempt++) {
    await sleep(delayMs * 2 ** (attempt - 1))
    try {
      return await fn()
    } catch (err) {
      if (attempt >= attempts) {
        throw err
      }
    }
  }
}
