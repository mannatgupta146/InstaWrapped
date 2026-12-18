// Dedicated Web Worker entry for future off-thread ZIP parsing
self.addEventListener("message", (event: MessageEvent<{ type: string }>) => {
  if (event.data?.type === "PING") {
    self.postMessage({ type: "PONG" });
  }
});
