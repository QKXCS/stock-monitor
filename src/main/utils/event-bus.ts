type Listener = (...args: unknown[]) => void;

class EventBus {
  private listeners: Map<string, Listener[]> = new Map();

  on(event: string, listener: Listener): () => void {
    const list = this.listeners.get(event) || [];
    list.push(listener);
    this.listeners.set(event, list);
    return () => this.off(event, listener);
  }

  off(event: string, listener: Listener): void {
    const list = this.listeners.get(event);
    if (!list) return;
    this.listeners.set(event, list.filter(l => l !== listener));
  }

  emit(event: string, ...args: unknown[]): void {
    const list = this.listeners.get(event);
    if (!list) return;
    for (const listener of list) {
      listener(...args);
    }
  }

  removeAll(): void {
    this.listeners.clear();
  }
}

export const eventBus = new EventBus();
