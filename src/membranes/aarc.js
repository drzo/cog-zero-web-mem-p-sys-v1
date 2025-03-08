// AARCspace - AAR Container variant of Atomspace
import { Atomspace } from 'atomspace';
import { DeepTreeEchoRelation } from './echo.js';
import { PrologEngine } from './prolog.js';
import { EventEmitter } from 'eventemitter3';

export class AARCspace extends EventEmitter {
  constructor(options = {}) {
    super();
    this.atomspace = new Atomspace();
    this.echo = new DeepTreeEchoRelation(options.echo);
    this.prolog = new PrologEngine();
    this.typeRegistry = new Map();
    this.initialized = false;
  }

  async initialize() {
    if (!this.initialized) {
      await this.prolog.initialize();
      await this.initializeTypes();
      this.initialized = true;
    }
  }

  // Initialize AAR Container types
  async initializeTypes() {
    // Define base AAR types
    const baseTypes = {
      AARContainer: {
        parent: 'Atom',
        properties: ['id', 'type', 'state']
      },
      Agent: {
        parent: 'AARContainer',
        properties: ['capabilities', 'goals']
      },
      Arena: {
        parent: 'AARContainer',
        properties: ['rules', 'constraints']
      },
      Relation: {
        parent: 'AARContainer',
        properties: ['source', 'target', 'type']
      }
    };

    // Register types in Atomspace
    for (const [name, def] of Object.entries(baseTypes)) {
      await this.defineType(name, def);
    }
  }

  // Define new AAR Container type
  async defineType(name, definition) {
    const type = {
      ...definition,
      name,
      validate: this.createTypeValidator(definition)
    };
    
    this.typeRegistry.set(name, type);
    await this.atomspace.defineType(name, type);
    
    return type;
  }

  // Create validator function for type
  createTypeValidator(definition) {
    return (value) => {
      // Check required properties
      for (const prop of definition.properties) {
        if (!(prop in value)) {
          throw new Error(`Missing required property: ${prop}`);
        }
      }

      // Check parent type constraints
      if (definition.parent) {
        const parentType = this.typeRegistry.get(definition.parent);
        if (parentType && parentType.validate) {
          parentType.validate(value);
        }
      }

      return true;
    };
  }

  // Create AAR Container Atom
  async createAtom(type, value) {
    const typeDefinition = this.typeRegistry.get(type);
    if (!typeDefinition) {
      throw new Error(`Unknown type: ${type}`);
    }

    // Validate value against type
    typeDefinition.validate(value);

    // Create atom in Atomspace
    const atom = await this.atomspace.createAtom(type, value);

    // Map to reservoir state if echo integration enabled
    if (this.echo) {
      const state = this.echo.mapMembraneToState({
        depth: 1,
        objects: [{ 
          label: atom.id,
          multiplicity: 1,
          properties: value
        }]
      });
      atom.reservoirState = state;
    }

    return atom;
  }

  // Create Agent atom
  async createAgent(id, properties = {}) {
    return this.createAtom('Agent', {
      id,
      type: 'Agent',
      state: {},
      capabilities: [],
      goals: [],
      ...properties
    });
  }

  // Create Arena atom
  async createArena(id, properties = {}) {
    return this.createAtom('Arena', {
      id,
      type: 'Arena', 
      state: {},
      rules: [],
      constraints: [],
      ...properties
    });
  }

  // Create Relation atom
  async createRelation(sourceId, targetId, type = 'default') {
    return this.createAtom('Relation', {
      id: `${sourceId}-${targetId}`,
      type: 'Relation',
      state: {},
      source: sourceId,
      target: targetId,
      relationType: type
    });
  }

  // Query atoms by type and pattern
  async query(type, pattern = {}) {
    return this.atomspace.query(type, pattern);
  }

  // Update atom state
  async updateAtom(id, updates) {
    const atom = await this.atomspace.getAtom(id);
    if (!atom) {
      throw new Error(`Atom not found: ${id}`);
    }

    // Update atom value
    const newValue = { ...atom.value, ...updates };
    
    // Validate against type
    const type = this.typeRegistry.get(atom.type);
    type.validate(newValue);

    // Update atom
    await this.atomspace.updateAtom(id, newValue);

    // Update reservoir state if echo integration enabled
    if (this.echo && atom.reservoirState) {
      const state = this.echo.mapMembraneToState({
        depth: 1,
        objects: [{
          label: atom.id,
          multiplicity: 1,
          properties: newValue
        }]
      });
      atom.reservoirState = state;
    }

    return atom;
  }

  // Get atom by ID
  async getAtom(id) {
    return this.atomspace.getAtom(id);
  }

  // Remove atom
  async removeAtom(id) {
    return this.atomspace.removeAtom(id);
  }

  // Get all atoms of a type
  async getAtomsByType(type) {
    return this.atomspace.getAtomsByType(type);
  }

  // Check if two atoms are connected
  async areConnected(atom1Id, atom2Id) {
    const relations = await this.query('Relation', {
      source: atom1Id,
      target: atom2Id
    });
    return relations.length > 0;
  }

  // Get all relations for an atom
  async getRelations(atomId) {
    return this.query('Relation', {
      $or: [
        { source: atomId },
        { target: atomId }
      ]
    });
  }

  // Integrate with Echo State Network
  async evolveState(atomId, input, bSeriesCoefficients) {
    const atom = await this.getAtom(atomId);
    if (!atom || !atom.reservoirState) {
      throw new Error(`No reservoir state for atom: ${atomId}`);
    }

    // Update reservoir state
    const newState = this.echo.updateState(
      atom.reservoirState,
      input,
      bSeriesCoefficients
    );

    // Map new state back to P-System evolution
    const evolution = this.echo.mapStateToEvolution(newState);

    // Update atom state based on evolution
    await this.updateAtom(atomId, {
      state: {
        ...atom.value.state,
        evolution
      }
    });

    return evolution;
  }

  // Train atom state prediction
  async trainPrediction(atomId, states, targets) {
    const atom = await this.getAtom(atomId);
    if (!atom || !atom.reservoirState) {
      throw new Error(`No reservoir state for atom: ${atomId}`);
    }

    const weights = this.echo.trainOutput(states, targets);
    
    await this.updateAtom(atomId, {
      state: {
        ...atom.value.state,
        predictionWeights: weights
      }
    });

    return weights;
  }

  // Predict atom state
  async predictState(atomId) {
    const atom = await this.getAtom(atomId);
    if (!atom || !atom.reservoirState || !atom.value.state.predictionWeights) {
      throw new Error(`Cannot predict state for atom: ${atomId}`);
    }

    return this.echo.predict(atom.value.state.predictionWeights);
  }

  // Clean up resources
  async cleanup() {
    await this.atomspace.clear();
    if (this.echo) {
      this.echo.reset();
    }
    this.typeRegistry.clear();
    this.removeAllListeners();
  }
}