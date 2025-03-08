// Membrane-based agent communication system
export class AgentCommunicationMembrane {
  constructor() {
    this.membranes = new Map();
    this.messageQueue = new Map();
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

  async createAgentMembrane(agentId) {
    if (this.membranes.has(agentId)) {
      throw new Error(`Agent membrane ${agentId} already exists`);
    }

    const membrane = {
      id: agentId,
      inbox: [],
      outbox: [],
      patterns: new Map(),
      state: new Map()
    };

    this.membranes.set(agentId, membrane);
    this.messageQueue.set(agentId, []);

    this.emit('membraneCreated', membrane);
    return membrane;
  }

  async sendMessage(fromAgent, toAgent, message, urgent = false) {
    const targetMembrane = this.membranes.get(toAgent);
    if (!targetMembrane) {
      throw new Error(`Target agent ${toAgent} not found`);
    }

    const messageObj = {
      id: this._generateId(),
      from: fromAgent,
      to: toAgent,
      content: message,
      urgent,
      timestamp: Date.now()
    };

    // Add to target's message queue
    const queue = this.messageQueue.get(toAgent);
    if (urgent) {
      queue.unshift(messageObj);
    } else {
      queue.push(messageObj);
    }

    this.emit('messageSent', messageObj);
    return messageObj;
  }

  async getMessages(agentId) {
    const membrane = this.membranes.get(agentId);
    if (!membrane) {
      throw new Error(`Agent ${agentId} not found`);
    }

    // Process message queue
    const queue = this.messageQueue.get(agentId);
    const messages = [];

    while (queue.length > 0) {
      const msg = queue.shift();
      membrane.inbox.push(msg);
      messages.push(msg);
    }

    this.emit('messagesReceived', { agentId, messages });
    return messages;
  }

  async addPattern(agentId, pattern, handler) {
    const membrane = this.membranes.get(agentId);
    if (!membrane) {
      throw new Error(`Agent ${agentId} not found`);
    }

    const id = this._generateId();
    membrane.patterns.set(id, { pattern, handler });
    return id;
  }

  async matchPatterns(agentId, message) {
    const membrane = this.membranes.get(agentId);
    if (!membrane) {
      throw new Error(`Agent ${agentId} not found`);
    }

    const matches = [];
    for (const [id, { pattern, handler }] of membrane.patterns) {
      if (this._matchesPattern(message, pattern)) {
        try {
          const result = await handler(message);
          matches.push({ id, result });
        } catch (error) {
          matches.push({ id, error: error.message });
        }
      }
    }

    return matches;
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

  async cleanup(agentId) {
    if (agentId) {
      const membrane = this.membranes.get(agentId);
      if (membrane) {
        this.membranes.delete(agentId);
        this.messageQueue.delete(agentId);
        this.emit('membraneRemoved', membrane);
      }
    } else {
      this.membranes.clear();
      this.messageQueue.clear();
      this.listeners.clear();
      this.emit('cleanup');
    }
  }

  _generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}