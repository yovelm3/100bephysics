import { afterEach } from "vitest";

// A long file of heavy synchronous tests never lets the worker read the runner's replies, and after
// 60 s vitest fails the run ("Timeout calling onTaskUpdate") although every test passed: this broke
// the build on slower machines. One turn of the event loop after each test keeps the replies flowing.
afterEach(() => new Promise<void>((resolve) => setImmediate(resolve)));
