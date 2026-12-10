export class Collector { constructor({intervalMinutes, onCollect, onState}) { this.intervalMinutes = intervalMinutes; this.onCollect = onCollect; this.onState = onState; this.timer = null; this.running = false; this.busy = false; this.nextAt = null; }
  start() { if (this.running) return; this.running = true; this.tick(); this.onState?.(this.state()); }
  stop() { this.running = false; clearTimeout(this.timer); this.timer = null; this.nextAt = null; this.onState?.(this.state()); }
  async tick() { if (!this.running || this.busy) return; this.busy = true; try { await this.onCollect?.(); } finally { this.busy = false; if (this.running) { this.nextAt = Date.now() + this.intervalMinutes * 60000; this.timer = setTimeout(() => this.tick(), this.intervalMinutes * 60000); this.onState?.(this.state()); } } }
  state() { return {running:this.running,busy:this.busy,nextAt:this.nextAt}; }
}
