import { EventEmitter } from 'eventemitter3';
import { nanoid } from 'nanoid';
import { Matrix } from 'ml-matrix';

// AAR Container base class
class AARContainer extends EventEmitter {
  constructor(id = nanoid()) {
    super();
    this.id = id;
    this.type = 'container';
    this.state = new Map();
    this.properties = new Map();
  }

  setState(key, value) {
    this.state.set(key, value);
    this.emit('stateChange', { key, value });
  }

  getState(key) {
    return this.state.get(key);
  }

  setProperty(key, value) {
    this.properties.set(key, value);
    this.emit('propertyChange', { key, value });
  }

  getProperty(key) {
    return this.properties.get(key);
  }
}

// Agent container
export class Agent extends AARContainer {
  constructor(id, options = {}) {
    super(id);
    this.type = 'agent';
    this.capabilities = new Set(options.capabilities || []);
    this.goals = new Set(options.goals || []);
  }

  addCapability(capability) {
    this.capabilities.add(capability);
    this.emit('capabilityAdded', capability);
  }

  addGoal(goal) {
    this.goals.add(goal);
    this.emit('goalAdded', goal);
  }

  hasCapability(capability) {
    return this.capabilities.has(capability);
  }

  hasGoal(goal) {
    return this.goals.has(goal);
  }
}

// Arena container
export class Arena extends AARContainer {
  constructor(id, options = {}) {
    super(id);
    this.type = 'arena';
    this.rules = new Map();
    this.constraints = new Map();
  }

  addRule(name, rule) {
    this.rules.set(name, rule);
    this.emit('ruleAdded', { name, rule });
  }

  addConstraint(name, constraint) {
    this.constraints.set(name, constraint);
    this.emit('constraintAdded', { name, constraint });
  }

  checkConstraints(agent) {
    for (const [name, constraint] of this.constraints) {
      if (!constraint(agent)) {
        return false;
      }
    }
    return true;
  }

  applyRules(agent) {
    const results = [];
    for (const [name, rule] of this.rules) {
      const result = rule(agent);
      results.push({ name, result });
    }
    return results;
  }
}

// Relation container
export class Relation extends AARContainer {
  constructor(sourceId, targetId, type = 'default') {
    super(nanoid());
    this.type = 'relation';
    this.sourceId = sourceId;
    this.targetId = targetId;
    this.relationType = type;
  }

  matches(pattern) {
    return (
      (!pattern.sourceId || pattern.sourceId === this.sourceId) &&
      (!pattern.targetId || pattern.targetId === this.targetId) &&
      (!pattern.type || pattern.type === this.relationType)
    );
  }
}

// AAR System for managing containers and relations
export class AARSystem extends EventEmitter {
  constructor() {
    super();
    this.agents = new Map();
    this.arenas = new Map();
    this.relations = new Map();
  }

  // Agent management
  createAgent(id, properties = {}) {
    const agent = new Agent(id, properties);
    this.agents.set(id, agent);
    this.emit('agentCreated', agent);
    return agent;
  }

  getAgent(id) {
    return this.agents.get(id);
  }

  // Arena management
  createArena(id, rules = {}) {
    const arena = new Arena(id, rules);
    this.arenas.set(id, arena);
    this.emit('arenaCreated', arena);
    return arena;
  }

  getArena(id) {
    return this.arenas.get(id);
  }

  // Relation management
  createRelation(sourceId, targetId, type) {
    const relation = new Relation(sourceId, targetId, type);
    this.relations.set(relation.id, relation);
    this.emit('relationCreated', relation);
    return relation;
  }

  getRelation(id) {
    return this.relations.get(id);
  }

  // Query relations
  findRelations(pattern = {}) {
    return Array.from(this.relations.values())
      .filter(relation => relation.matches(pattern));
  }

  // State evolution
  async evolveState(containerId, input, bSeriesCoefficients) {
    const container = this.agents.get(containerId) || this.arenas.get(containerId);
    if (!container) {
      throw new Error(`Container ${containerId} not found`);
    }

    // Create state matrix
    const state = new Matrix(input);
    
    // Apply B-Series evolution
    let evolvedState = state.clone();
    for (let i = 0; i < bSeriesCoefficients.length; i++) {
      const term = this.computeBSeriesTerm(state, i);
      evolvedState = evolvedState.add(term.mul(bSeriesCoefficients[i]));
    }

    // Update container state
    container.setState('evolved', evolvedState);
    
    return evolvedState;
  }

  // Compute B-Series term
  computeBSeriesTerm(state, order) {
    if (order === 0) return state;
    
    const prevTerm = this.computeBSeriesTerm(state, order - 1);
    return prevTerm.mmul(prevTerm);
  }

  // Clean up
  cleanup() {
    this.agents.clear();
    this.arenas.clear();
    this.relations.clear();
    this.removeAllListeners();
  }
}