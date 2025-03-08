// Relation between P-System membranes and B-Series rooted trees
import { EventEmitter } from 'eventemitter3';
import { nanoid } from 'nanoid';

export class AARRelation extends EventEmitter {
  constructor() {
    super();
    this.relations = new Map();
  }

  // Create a relation between a B-Series rooted tree (agent) and P-System membrane (arena)
  createRelation(agentId, arenaId, properties = {}) {
    const relationId = nanoid();
    
    // The relation maps B-Series tree structure to P-System membrane hierarchy
    const relation = {
      id: relationId,
      agentId,
      arenaId,
      // B-Series order maps to P-System membrane depth
      orderToDepth: properties.orderToDepth || true,
      // Tree nodes map to objects in membranes
      nodesToObjects: properties.nodesToObjects || true,
      // Tree structure maps to membrane hierarchy
      structureToHierarchy: properties.structureToHierarchy || true,
      // Track evolution steps
      evolutionSteps: [],
      // Timestamp
      created: Date.now()
    };

    this.relations.set(relationId, relation);
    this.emit('relationCreated', relation);
    return relation;
  }

  // Map B-Series tree to P-System configuration
  mapTreeToMembrane(tree, membrane) {
    // Map tree depth to membrane hierarchy
    const membraneConfig = {
      depth: tree.depth,
      objects: [],
      children: []
    };

    // Map tree nodes to membrane objects
    tree.nodes.forEach(node => {
      membraneConfig.objects.push({
        label: node.label,
        multiplicity: node.degree,
        properties: node.properties
      });
    });

    // Recursively map subtrees to child membranes
    tree.children.forEach(child => {
      membraneConfig.children.push(this.mapTreeToMembrane(child));
    });

    return membraneConfig;
  }

  // Map P-System evolution to B-Series composition
  mapEvolutionToComposition(evolution) {
    // Track evolution steps that correspond to B-Series compositions
    const composition = {
      steps: [],
      order: evolution.depth,
      coefficients: []
    };

    // Map each evolution step
    evolution.steps.forEach(step => {
      composition.steps.push({
        rules: step.rules.map(rule => ({
          from: this.mapObjectToNode(rule.from),
          to: this.mapObjectToNode(rule.to),
          coefficient: rule.coefficient
        }))
      });
    });

    // Calculate B-Series coefficients from evolution
    composition.coefficients = this.calculateCoefficients(evolution);

    return composition;
  }

  // Map P-System object to B-Series tree node
  mapObjectToNode(object) {
    return {
      label: object.label,
      degree: object.multiplicity,
      properties: object.properties,
      children: object.children?.map(child => this.mapObjectToNode(child)) || []
    };
  }

  // Calculate B-Series coefficients from P-System evolution
  calculateCoefficients(evolution) {
    const coefficients = [];
    
    // Each evolution step contributes to coefficients
    evolution.steps.forEach(step => {
      // Calculate coefficient based on:
      // - Number of objects consumed/produced
      // - Membrane depth changes
      // - Rule application order
      const coefficient = {
        order: step.depth,
        value: this.computeStepCoefficient(step),
        rules: step.rules
      };
      
      coefficients.push(coefficient);
    });

    return coefficients;
  }

  // Compute coefficient for a single evolution step
  computeStepCoefficient(step) {
    let coefficient = 1;
    
    // Adjust for object multiplicity
    step.rules.forEach(rule => {
      coefficient *= rule.from.multiplicity;
    });
    
    // Adjust for membrane depth
    coefficient *= Math.pow(2, step.depth);
    
    // Normalize by factorial of rule count
    coefficient /= this.factorial(step.rules.length);
    
    return coefficient;
  }

  // Get relation by ID
  getRelation(relationId) {
    return this.relations.get(relationId);
  }

  // Update relation properties
  updateRelation(relationId, properties) {
    const relation = this.relations.get(relationId);
    if (!relation) {
      throw new Error(`Relation ${relationId} not found`);
    }

    Object.assign(relation, properties);
    this.emit('relationUpdated', relation);
    return relation;
  }

  // Record evolution step in relation
  recordEvolutionStep(relationId, step) {
    const relation = this.relations.get(relationId);
    if (!relation) {
      throw new Error(`Relation ${relationId} not found`);
    }

    relation.evolutionSteps.push({
      ...step,
      timestamp: Date.now()
    });

    this.emit('evolutionRecorded', {
      relationId,
      step
    });
  }

  // Helper function for factorial calculation
  factorial(n) {
    if (n <= 1) return 1;
    return n * this.factorial(n - 1);
  }

  // Clean up relation
  removeRelation(relationId) {
    const relation = this.relations.get(relationId);
    if (relation) {
      this.relations.delete(relationId);
      this.emit('relationRemoved', relation);
    }
    return relation;
  }

  // Get all relations
  getAllRelations() {
    return Array.from(this.relations.values());
  }

  // Get relations by agent
  getRelationsByAgent(agentId) {
    return this.getAllRelations().filter(r => r.agentId === agentId);
  }

  // Get relations by arena
  getRelationsByArena(arenaId) {
    return this.getAllRelations().filter(r => r.arenaId === arenaId);
  }

  // Clean up all relations
  cleanup() {
    this.relations.clear();
    this.emit('cleanup');
    this.removeAllListeners();
  }
}