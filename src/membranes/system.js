// Core membrane system implementation
class MembraneSystem {
  constructor() {
    this.membranes = new Map();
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

  // Membrane management
  async createMembrane(id, options = {}) {
    if (this.membranes.has(id)) {
      throw new Error(`Membrane ${id} already exists`);
    }

    const membrane = new Membrane(id);
    this.membranes.set(id, membrane);

    if (options.parent) {
      const parent = this.membranes.get(options.parent);
      if (!parent) {
        throw new Error(`Parent membrane ${options.parent} not found`);
      }
      parent.addChild(membrane);
    }

    this.emit('membraneCreated', membrane);
    return membrane;
  }

  getMembrane(id) {
    return this.membranes.get(id);
  }

  async removeMembrane(id) {
    const membrane = this.membranes.get(id);
    if (!membrane) {
      throw new Error(`Membrane ${id} not found`);
    }

    await membrane.cleanup();
    this.membranes.delete(id);
    this.emit('membraneRemoved', id);
  }

  // Evolution methods
  async evolve(id) {
    const membrane = this.membranes.get(id);
    if (!membrane) {
      throw new Error(`Membrane ${id} not found`);
    }

    // Evolve the membrane state
    const currentState = Array.from(membrane.state.entries());
    const evolvedState = new Map();

    // Process each state entry
    for (const [key, value] of currentState) {
      // Apply evolution rules based on patterns
      for (const [patternId, {pattern, handler}] of membrane.patterns) {
        if (membrane._matchesPattern({key, value}, pattern)) {
          const result = await handler({key, value});
          if (result !== null) {
            evolvedState.set(key, result);
          }
        }
      }
    }

    // Update membrane state with evolved values
    for (const [key, value] of evolvedState) {
      await membrane.setState(key, value);
    }

    this.emit('membraneEvolved', {
      id,
      oldState: currentState,
      newState: Array.from(evolvedState.entries())
    });

    return evolvedState;
  }

  // Object management
  async addObjects(id, objects) {
    const membrane = this.membranes.get(id);
    if (!membrane) {
      throw new Error(`Membrane ${id} not found`);
    }

    // Add objects to membrane state
    for (const [region, items] of Object.entries(objects)) {
      const currentItems = membrane.getState(region) || [];
      const newItems = Array.isArray(items) ? items : [items];
      
      await membrane.setState(region, [...currentItems, ...newItems]);
    }

    this.emit('objectsAdded', {
      id,
      objects
    });
  }

  async getConfiguration(id) {
    const membrane = this.membranes.get(id);
    if (!membrane) {
      throw new Error(`Membrane ${id} not found`);
    }

    // Get current membrane configuration
    const config = {};
    for (const [key, value] of membrane.state) {
      config[key] = value;
    }

    return config;
  }

  // System-wide operations
  async broadcast(message, filter = () => true) {
    const promises = [];
    for (const membrane of this.membranes.values()) {
      if (filter(membrane)) {
        promises.push(membrane.matchMessage(message));
      }
    }
    return Promise.all(promises);
  }

  async setState(key, value, filter = () => true) {
    const promises = [];
    for (const membrane of this.membranes.values()) {
      if (filter(membrane)) {
        promises.push(membrane.setState(key, value));
      }
    }
    return Promise.all(promises);
  }

  // Monitoring and stats
  getStats() {
    const stats = {
      membraneCount: this.membranes.size,
      membranes: {}
    };

    for (const [id, membrane] of this.membranes) {
      stats.membranes[id] = membrane.getStats();
    }

    return stats;
  }

  // Cleanup
  async cleanup() {
    const promises = [];
    for (const membrane of this.membranes.values()) {
      promises.push(membrane.cleanup());
    }
    await Promise.all(promises);
    this.membranes.clear();
    this.listeners.clear();
    this.emit('cleanup');
  }
}

export { MembraneSystem };