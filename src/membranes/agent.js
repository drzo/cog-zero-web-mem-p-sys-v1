import { Membrane } from './membrane.js';

export class AgentMembrane extends Membrane {
  constructor(id, options = {}) {
    super(id, options);
    
    // Set up message patterns
    this.addPattern(
      msg => msg.type === 'command',
      this._handleCommand.bind(this)
    );

    this.addPattern(
      msg => msg.type === 'query',
      this._handleQuery.bind(this)
    );

    this.addPattern(
      msg => msg.type === 'event',
      this._handleEvent.bind(this)
    );
  }

  // Message handlers
  async _handleCommand(message) {
    const { command, args } = message;
    
    this.history.push({
      type: 'command_received',
      command,
      args,
      timestamp: Date.now()
    });

    try {
      const result = await this.execute(async () => {
        // Execute command logic
        return { success: true, command, result: 'Command executed' };
      });

      return result;
    } catch (error) {
      return {
        success: false,
        command,
        error: error.message
      };
    }
  }

  async _handleQuery(message) {
    const { query, params } = message;

    this.history.push({
      type: 'query_received', 
      query,
      params,
      timestamp: Date.now()
    });

    try {
      const result = await this.execute(async () => {
        // Execute query logic
        return { success: true, query, result: 'Query executed' };
      });

      return result;
    } catch (error) {
      return {
        success: false,
        query,
        error: error.message
      };
    }
  }

  async _handleEvent(message) {
    const { event, data } = message;

    this.history.push({
      type: 'event_received',
      event,
      data,
      timestamp: Date.now()
    });

    try {
      const result = await this.execute(async () => {
        // Execute event handling logic
        return { success: true, event, result: 'Event handled' };
      });

      return result;
    } catch (error) {
      return {
        success: false,
        event,
        error: error.message
      };
    }
  }

  // Agent-specific methods
  async sendMessage(targetId, message) {
    if (!this.parent) {
      throw new Error('Agent membrane must be part of a membrane system');
    }

    const target = this.parent.children.get(targetId);
    if (!target) {
      throw new Error(`Target agent ${targetId} not found`);
    }

    return target.matchMessage(message);
  }

  // State management with validation
  async setState(key, value, options = {}) {
    if (options.validate) {
      const valid = await this.execute(async () => {
        return options.validate(value);
      });

      if (!valid) {
        throw new Error(`Invalid state value for key: ${key}`);
      }
    }

    return super.setState(key, value, options);
  }
}