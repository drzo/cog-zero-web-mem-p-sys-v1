// Core membrane class implementation
export class Membrane {
  constructor(id) {
    this.id = id;
    this.state = new Map();
    this.patterns = new Map();
    this.history = [];
    this.children = new Map();
    this.parent = null;
    this.listeners = new Map();
  }

  // Event emitter functionality
  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(handler);
  }

  off(event, handler) {
    if (this.listeners.has(event)) {
      this.listeners.get(event).delete(handler);
    }
  }

  emit(event, data) {
    if (this.listeners.has(event)) {
      for (const handler of this.listeners.get(event)) {
        handler(data);
      }
    }
  }

  // State management
  async setState(key, value, options = {}) {
    const oldValue = this.state.get(key);
    const timestamp = Date.now();

    // Record history
    this.history.push({
      type: 'state_update',
      key,
      oldValue,
      newValue: value,
      timestamp
    });

    // Update state
    this.state.set(key, value);

    // Emit change event
    this.emit('stateChange', { key, oldValue, value, timestamp });

    // Propagate to children if specified
    if (options.propagate) {
      for (const child of this.children.values()) {
        await child.setState(key, value, { ...options, propagate: false });
      }
    }

    return true;
  }

  getState(key) {
    return this.state.get(key);
  }

  // Pattern matching
  addPattern(pattern, handler) {
    const id = this._generateId();
    this.patterns.set(id, { pattern, handler });
    return id;
  }

  removePattern(id) {
    return this.patterns.delete(id);
  }

  async matchMessage(message) {
    for (const [id, { pattern, handler }] of this.patterns) {
      if (this._matchesPattern(message, pattern)) {
        return await handler(message);
      }
    }
    return null;
  }

  _matchesPattern(message, pattern) {
    if (typeof pattern === 'function') {
      return pattern(message);
    }
    if (pattern instanceof RegExp) {
      return pattern.test(JSON.stringify(message));
    }
    return JSON.stringify(message).includes(JSON.stringify(pattern));
  }

  // Task execution
  async execute(task) {
    const start = Date.now();
    try {
      const result = await task();
      this.history.push({
        type: 'task_complete',
        task: task.name || 'anonymous',
        duration: Date.now() - start,
        timestamp: start,
        success: true
      });
      return result;
    } catch (error) {
      this.history.push({
        type: 'task_error',
        task: task.name || 'anonymous',
        error: error.message,
        duration: Date.now() - start,
        timestamp: start,
        success: false
      });
      throw error;
    }
  }

  // Membrane hierarchy
  addChild(membrane) {
    membrane.parent = this;
    this.children.set(membrane.id, membrane);
    this.emit('childAdded', membrane);
    return membrane;
  }

  removeChild(id) {
    const membrane = this.children.get(id);
    if (membrane) {
      membrane.parent = null;
      this.children.delete(id);
      this.emit('childRemoved', membrane);
    }
    return membrane;
  }

  // Cleanup
  async cleanup() {
    // Clean up children first
    for (const child of this.children.values()) {
      await child.cleanup();
    }

    // Clear internal state
    this.state.clear();
    this.patterns.clear();
    this.children.clear();
    this.history = [];
    this.listeners.clear();

    // Remove from parent if exists
    if (this.parent) {
      this.parent.removeChild(this.id);
    }

    this.emit('cleanup');
  }

  // Utilities
  getHistory(filter = {}) {
    return this.history.filter(entry => {
      for (const [key, value] of Object.entries(filter)) {
        if (entry[key] !== value) return false;
      }
      return true;
    });
  }

  getStats() {
    return {
      id: this.id,
      stateSize: this.state.size,
      patternCount: this.patterns.size,
      childCount: this.children.size,
      historyLength: this.history.length
    };
  }

  _generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}