import { Worker } from 'worker_threads';
import { EventEmitter } from 'eventemitter3';
import { nanoid } from 'nanoid';

export class ESMAgent extends EventEmitter {
  constructor(options = {}) {
    super();
    this.id = options.id || nanoid();
    this.worker = null;
    this.isRunning = false;
    this.messageQueue = [];
    this.options = options;
  }

  async initialize() {
    // Create worker with ESM module
    const workerCode = `
      import { parentPort } from 'worker_threads';
      
      // Agent state
      const state = {
        id: '${this.id}',
        messageHandlers: new Map(),
        patterns: new Map()
      };

      // Message handling
      parentPort.on('message', async (message) => {
        try {
          switch (message.type) {
            case 'EXECUTE':
              const result = await executeTask(message.task, message.args);
              parentPort.postMessage({ type: 'RESULT', id: message.id, result });
              break;
              
            case 'ADD_PATTERN':
              addPattern(message.pattern, message.handler);
              parentPort.postMessage({ type: 'PATTERN_ADDED', id: message.id });
              break;
              
            case 'MATCH_MESSAGE':
              const matches = await matchMessage(message.data);
              parentPort.postMessage({ type: 'MATCHES', id: message.id, matches });
              break;
              
            default:
              throw new Error('Unknown message type: ' + message.type);
          }
        } catch (error) {
          parentPort.postMessage({ type: 'ERROR', id: message.id, error: error.message });
        }
      });

      // Task execution
      async function executeTask(task, args) {
        const fn = new Function('return ' + task)();
        return await fn(...args);
      }

      // Pattern matching
      function addPattern(pattern, handler) {
        const id = Date.now().toString();
        state.patterns.set(id, { pattern, handler });
        return id;
      }

      async function matchMessage(message) {
        const matches = [];
        for (const [id, { pattern, handler }] of state.patterns) {
          if (matchesPattern(message, pattern)) {
            try {
              const result = await executeTask(handler, [message]);
              matches.push({ id, result });
            } catch (error) {
              matches.push({ id, error: error.message });
            }
          }
        }
        return matches;
      }

      function matchesPattern(message, pattern) {
        if (typeof pattern === 'function') {
          return pattern(message);
        }
        if (pattern instanceof RegExp) {
          return pattern.test(JSON.stringify(message));
        }
        return JSON.stringify(message).includes(JSON.stringify(pattern));
      }
    `;

    // Create blob URL for worker code
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const workerUrl = URL.createObjectURL(blob);

    // Create and start worker
    this.worker = new Worker(workerUrl, { type: 'module' });
    
    // Set up message handling
    this.worker.on('message', (message) => {
      this.handleWorkerMessage(message);
    });

    this.worker.on('error', (error) => {
      this.emit('error', error);
    });

    this.isRunning = true;
    
    // Process any queued messages
    while (this.messageQueue.length > 0) {
      const message = this.messageQueue.shift();
      await this.sendToWorker(message);
    }
  }

  async execute(task, ...args) {
    const message = {
      type: 'EXECUTE',
      id: nanoid(),
      task: task.toString(),
      args
    };
    return this.sendToWorker(message);
  }

  async addPattern(pattern, handler) {
    const message = {
      type: 'ADD_PATTERN',
      id: nanoid(),
      pattern: pattern.toString(),
      handler: handler.toString()
    };
    return this.sendToWorker(message);
  }

  async matchMessage(data) {
    const message = {
      type: 'MATCH_MESSAGE',
      id: nanoid(),
      data
    };
    return this.sendToWorker(message);
  }

  async sendToWorker(message) {
    if (!this.isRunning) {
      this.messageQueue.push(message);
      return;
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('Worker message timeout'));
      }, this.options.timeout || 5000);

      this.once(message.id, (response) => {
        clearTimeout(timeoutId);
        if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });

      this.worker.postMessage(message);
    });
  }

  handleWorkerMessage(message) {
    this.emit(message.id, message);
  }

  async terminate() {
    if (this.worker) {
      await this.worker.terminate();
      this.worker = null;
    }
    this.isRunning = false;
    this.messageQueue = [];
    this.removeAllListeners();
  }
}

export class ESMMembraneSystem {
  constructor() {
    this.agents = new Map();
  }

  async createAgent(id, options = {}) {
    if (this.agents.has(id)) {
      throw new Error(`Agent ${id} already exists`);
    }

    const agent = new ESMAgent({ id, ...options });
    await agent.initialize();
    this.agents.set(id, agent);
    return agent;
  }

  getAgent(id) {
    return this.agents.get(id);
  }

  async removeAgent(id) {
    const agent = this.agents.get(id);
    if (agent) {
      await agent.terminate();
      this.agents.delete(id);
    }
  }

  async cleanup() {
    const promises = [];
    for (const agent of this.agents.values()) {
      promises.push(agent.terminate());
    }
    await Promise.all(promises);
    this.agents.clear();
  }
}