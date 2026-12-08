export class KeyedTimers {
  private readonly stops = new Map<string, () => void>();

  after(key: string, ms: number, run: () => void): void {
    this.stop(key);
    const timer = setTimeout(() => {
      this.stops.delete(key);
      run();
    }, ms);
    this.stops.set(key, () => clearTimeout(timer));
  }

  every(key: string, ms: number, run: () => void): void {
    this.stop(key);
    const timer = setInterval(run, ms);
    this.stops.set(key, () => clearInterval(timer));
  }

  has(key: string): boolean {
    return this.stops.has(key);
  }

  stop(key: string): void {
    this.stops.get(key)?.();
    this.stops.delete(key);
  }

  stopAll(): void {
    for (const key of this.stops.keys()) this.stop(key);
  }
}
