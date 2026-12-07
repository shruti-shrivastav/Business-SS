/**
 * Runs the 3D stage off the main thread: setup, shader compiling and every
 * frame happen here, so the page never waits on the GPU.
 */
import { createCore, handle, type Core, type CoreOptions, type StageMsg } from "./core";

type Init = { type: "init"; canvas: OffscreenCanvas; opts: CoreOptions };
const post = (m: unknown) => (self as unknown as Worker).postMessage(m);
let core: Core | null = null;
const queue: StageMsg[] = [];

self.onmessage = async (e: MessageEvent<Init | StageMsg>) => {
  const m = e.data;
  if (m.type !== "init") {
    if (core) handle(core, m);
    else queue.push(m);
    return;
  }
  try {
    core = await createCore(m.canvas, m.opts, (o) => post({ type: "fade", o }));
    queue.splice(0).forEach((q) => handle(core!, q));
    post({ type: "ready", stats: core.stats() });
    // tests read stats(); a light heartbeat keeps the page's copy current
    setInterval(() => core && post({ type: "stats", stats: core.stats() }), 500);
  } catch (err) {
    post({ type: "error", error: String(err) });
  }
};
