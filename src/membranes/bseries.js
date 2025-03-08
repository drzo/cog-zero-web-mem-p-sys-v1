// B-Series tree implementation
import { Matrix } from 'ml-matrix';

// Node in B-Series tree
class TreeNode {
  constructor(label, properties = {}) {
    this.id = this._generateId();
    this.label = label;
    this.properties = new Map(Object.entries(properties));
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

  addChild(node) {
    node.parent = this;
    this.children.set(node.id, node);
    this.emit('childAdded', node);
    return node;
  }

  removeChild(id) {
    const node = this.children.get(id);
    if (node) {
      node.parent = null;
      this.children.delete(id);
      this.emit('childRemoved', node);
    }
    return node;
  }

  setProperty(key, value) {
    this.properties.set(key, value);
    this.emit('propertyChanged', { key, value });
  }

  getProperty(key) {
    return this.properties.get(key);
  }

  get depth() {
    return this.parent ? this.parent.depth + 1 : 0;
  }

  get degree() {
    return this.children.size;
  }

  cleanup() {
    this.children.clear();
    this.properties.clear();
    this.listeners.clear();
    this.parent = null;
  }

  _generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}

// B-Series tree structure
export class BSeriesTree {
  constructor(root = new TreeNode('root')) {
    this.root = root;
    this.nodes = new Map([[root.id, root]]);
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

  addNode(parentId, label, properties = {}) {
    const parent = this.nodes.get(parentId);
    if (!parent) {
      throw new Error(`Parent node ${parentId} not found`);
    }

    const node = new TreeNode(label, properties);
    this.nodes.set(node.id, node);
    parent.addChild(node);
    this.emit('nodeAdded', node);
    return node;
  }

  removeNode(id) {
    const node = this.nodes.get(id);
    if (!node) return null;

    if (node.parent) {
      node.parent.removeChild(id);
    }
    this.nodes.delete(id);
    this.emit('nodeRemoved', node);
    return node;
  }

  getNode(id) {
    return this.nodes.get(id);
  }

  // Tree composition operations
  compose(other, coefficients) {
    const result = new BSeriesTree();
    
    // Map nodes based on B-Series coefficients
    for (let i = 0; i < coefficients.length; i++) {
      const coeff = coefficients[i];
      this.mapLevel(this.root, other.root, result.root, i, coeff);
    }

    return result;
  }

  mapLevel(node1, node2, resultNode, level, coefficient) {
    if (level === 0) {
      // Direct mapping
      this.mapNodes(node1, resultNode, coefficient);
    } else {
      // Recursive mapping
      for (const child1 of node1.children.values()) {
        for (const child2 of node2.children.values()) {
          const newNode = new TreeNode(
            `${child1.label}_${child2.label}`,
            this.combineProperties(child1, child2, coefficient)
          );
          resultNode.addChild(newNode);
          this.mapLevel(child1, child2, newNode, level - 1, coefficient);
        }
      }
    }
  }

  mapNodes(source, target, coefficient) {
    // Copy properties with coefficient scaling
    for (const [key, value] of source.properties) {
      if (typeof value === 'number') {
        target.setProperty(key, value * coefficient);
      } else {
        target.setProperty(key, value);
      }
    }

    // Recursively map children
    for (const child of source.children.values()) {
      const newNode = new TreeNode(
        child.label,
        Object.fromEntries(child.properties)
      );
      target.addChild(newNode);
      this.mapNodes(child, newNode, coefficient);
    }
  }

  combineProperties(node1, node2, coefficient) {
    const combined = new Map();
    
    // Combine numeric properties with coefficient
    for (const [key, value1] of node1.properties) {
      const value2 = node2.properties.get(key);
      if (typeof value1 === 'number' && typeof value2 === 'number') {
        combined.set(key, (value1 + value2) * coefficient);
      } else {
        combined.set(key, value1);
      }
    }

    // Add remaining properties from node2
    for (const [key, value2] of node2.properties) {
      if (!combined.has(key)) {
        combined.set(key, value2);
      }
    }

    return Object.fromEntries(combined);
  }

  // Convert tree to matrix representation
  toMatrix() {
    const size = this.nodes.size;
    const matrix = new Matrix(size, size);
    const nodeList = Array.from(this.nodes.values());
    
    // Build adjacency matrix
    nodeList.forEach((node, i) => {
      nodeList.forEach((other, j) => {
        if (node.children.has(other.id)) {
          matrix.set(i, j, 1);
        }
      });
    });

    return matrix;
  }

  // Create tree from matrix
  static fromMatrix(matrix, labels = []) {
    const tree = new BSeriesTree();
    const size = matrix.rows;

    // Create nodes
    for (let i = 0; i < size; i++) {
      const label = labels[i] || `node_${i}`;
      if (i === 0) {
        tree.root.label = label;
      } else {
        tree.addNode(tree.root.id, label);
      }
    }

    // Add connections
    const nodes = Array.from(tree.nodes.values());
    for (let i = 0; i < size; i++) {
      for (let j = 0; j < size; j++) {
        if (matrix.get(i, j) === 1) {
          nodes[i].addChild(nodes[j]);
        }
      }
    }

    return tree;
  }

  // Clean up
  cleanup() {
    for (const node of this.nodes.values()) {
      node.cleanup();
    }
    this.nodes.clear();
    this.listeners.clear();
  }
}