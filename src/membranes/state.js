// Membrane-based state synchronization
import { MembraneSystem } from './index.js';

export class StateSyncMembrane {
  constructor() {
    this.system = new MembraneSystem();
    this.stateMembranes = new Map();
  }

  async createStateMembrane(stateId, initialState = {}) {
    const rules = `
      @model(transition)
      def state_${stateId}() {
        @mu = [ [ ]'current [ ]'updates [ ]'history ]'state;
        
        // State update rules
        [update(K,V)]'updates [current(K,OV)]'current --> [current(K,V)]'current [history(K,OV)]'history;
        [update(K,V)]'updates --> [current(K,V)]'current;
        
        // Conflict resolution rules
        @priority(1) = [update(K,V1)]'updates [update(K,V2)]'updates --> [update(K,V2)]'updates;
        
        // History cleanup rules
        [history(K,V1)]'history [history(K,V2)]'history --> [history(K,V2)]'history;
      }
    `;

    const membrane = await this.system.createMembrane(stateId, rules);
    
    // Initialize state
    const initialUpdates = Object.entries(initialState).map(
      ([key, value]) => `current(${key},${JSON.stringify(value)})`
    );
    
    if (initialUpdates.length > 0) {
      await this.system.addObjects(stateId, {
        current: initialUpdates
      });
    }

    this.stateMembranes.set(stateId, membrane);
    return membrane;
  }

  async updateState(stateId, updates) {
    const membrane = this.stateMembranes.get(stateId);
    if (!membrane) {
      throw new Error(`State membrane ${stateId} not found`);
    }

    const updateObjects = Object.entries(updates).map(
      ([key, value]) => `update(${key},${JSON.stringify(value)})`
    );

    await this.system.addObjects(stateId, {
      updates: updateObjects
    });

    await this.system.evolve(stateId);
  }

  async getState(stateId) {
    const config = await this.system.getConfiguration(stateId);
    const state = {};
    
    config.current.forEach(item => {
      const match = item.match(/current\((.*?),(.*)\)/);
      if (match) {
        const [_, key, value] = match;
        state[key] = JSON.parse(value);
      }
    });

    return state;
  }

  async getHistory(stateId) {
    const config = await this.system.getConfiguration(stateId);
    return config.history.map(item => {
      const match = item.match(/history\((.*?),(.*)\)/);
      return match ? { key: match[1], value: JSON.parse(match[2]) } : null;
    }).filter(Boolean);
  }

  async cleanup(stateId) {
    if (stateId) {
      await this.system.removeMembrane(stateId);
      this.stateMembranes.delete(stateId);
    } else {
      for (const [id] of this.stateMembranes) {
        await this.cleanup(id);
      }
    }
  }
}