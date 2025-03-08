import { Matrix } from 'ml-matrix';

export class DeepTreeEchoRelation {
  constructor(options = {}) {
    this.reservoirSize = options.reservoirSize || 100;
    this.spectralRadius = options.spectralRadius || 0.9;
    this.inputScaling = options.inputScaling || 1.0;
    this.reservoirState = new Matrix(this.reservoirSize, 1);
    this.weights = this._initializeWeights();
  }

  _initializeWeights() {
    try {
      // Create random weight matrix
      const weights = Matrix.random(this.reservoirSize, this.reservoirSize);
      
      // Scale weights to desired spectral radius
      const eigenvalues = this._computeEigenvalues(weights);
      const maxEigenvalue = Math.max(...eigenvalues.map(e => Math.abs(e)));
      if (maxEigenvalue === 0) {
        throw new Error('Invalid eigenvalue computation');
      }
      const scalingFactor = this.spectralRadius / maxEigenvalue;
      
      return weights.mul(scalingFactor);
    } catch (error) {
      throw new Error(`Failed to initialize weights: ${error.message}`);
    }
  }

  _computeEigenvalues(matrix) {
    try {
      const n = matrix.rows;
      const eigenvalues = [];
      let currentMatrix = matrix.clone();

      for (let i = 0; i < n; i++) {
        const { value } = this._powerIteration(currentMatrix);
        if (isNaN(value)) {
          throw new Error('Invalid eigenvalue computation');
        }
        eigenvalues.push(value);

        // Deflate matrix
        if (i < n - 1) {
          currentMatrix = this._deflateMatrix(currentMatrix, value);
        }
      }

      return eigenvalues;
    } catch (error) {
      throw new Error(`Eigenvalue computation failed: ${error.message}`);
    }
  }

  _powerIteration(matrix, maxIterations = 100, tolerance = 1e-10) {
    try {
      let vector = Matrix.random(matrix.rows, 1);
      let lastEigenvalue = 0;

      for (let i = 0; i < maxIterations; i++) {
        // Normalize vector
        const norm = Math.sqrt(vector.transpose().mmul(vector).get(0, 0));
        if (norm === 0) {
          throw new Error('Zero vector encountered');
        }
        vector = vector.div(norm);

        // Compute new vector
        const newVector = matrix.mmul(vector);
        
        // Estimate eigenvalue
        const eigenvalue = newVector.transpose().mmul(vector).get(0, 0);

        // Check convergence
        if (Math.abs(eigenvalue - lastEigenvalue) < tolerance) {
          return { value: eigenvalue, vector };
        }

        lastEigenvalue = eigenvalue;
        vector = newVector;
      }

      return { value: lastEigenvalue, vector };
    } catch (error) {
      throw new Error(`Power iteration failed: ${error.message}`);
    }
  }

  _deflateMatrix(matrix, eigenvalue) {
    try {
      const n = matrix.rows;
      const identity = Matrix.eye(n, n);
      return matrix.sub(identity.mul(eigenvalue));
    } catch (error) {
      throw new Error(`Matrix deflation failed: ${error.message}`);
    }
  }

  mapMembraneToState(membraneConfig) {
    try {
      const state = new Matrix(this.reservoirSize, 1);
      
      let idx = 0;
      const mapObjects = (objects, depth = 0) => {
        if (!Array.isArray(objects)) return;
        
        objects.forEach(obj => {
          if (idx < this.reservoirSize) {
            state.set(idx, 0, this._encodeObject(obj, depth));
            idx++;
          }
        });
      };

      const processMembranes = (config, depth = 0) => {
        if (!config) return;
        mapObjects(config.objects, depth);
        if (Array.isArray(config.children)) {
          config.children.forEach(child => processMembranes(child, depth + 1));
        }
      };

      processMembranes(membraneConfig);
      return state;
    } catch (error) {
      throw new Error(`Failed to map membrane to state: ${error.message}`);
    }
  }

  _encodeObject(object, depth) {
    try {
      let value = 0;
      value += object.multiplicity || 1;
      value += depth * 0.1;
      value += (object.label?.charCodeAt(0) || 0) * 0.01;
      
      return Math.tanh(value);
    } catch (error) {
      throw new Error(`Failed to encode object: ${error.message}`);
    }
  }

  updateState(input, bSeriesCoefficients) {
    try {
      const scaledInput = input.mul(this.inputScaling);
      
      let newState = this.reservoirState.clone();
      bSeriesCoefficients.forEach((coeff, order) => {
        const term = this._computeBSeriesTerm(
          this.reservoirState,
          scaledInput,
          order
        );
        newState = newState.add(term.mul(coeff));
      });

      newState = newState.map(x => Math.tanh(x));
      
      this.reservoirState = newState;
      return newState;
    } catch (error) {
      throw new Error(`Failed to update state: ${error.message}`);
    }
  }

  _computeBSeriesTerm(state, input, order) {
    try {
      if (order === 0) return state;
      if (order === 1) return this.weights.mmul(state).add(input);
      
      const prevTerm = this._computeBSeriesTerm(state, input, order - 1);
      return this.weights.mmul(prevTerm);
    } catch (error) {
      throw new Error(`Failed to compute B-Series term: ${error.message}`);
    }
  }

  mapStateToEvolution(state) {
    try {
      const evolution = {
        depth: Math.ceil(Math.log2(this.reservoirSize)),
        steps: []
      };

      for (let i = 0; i < this.reservoirSize; i++) {
        const value = state.get(i, 0);
        if (Math.abs(value) > 0.1) {
          evolution.steps.push({
            depth: Math.floor(i / (this.reservoirSize / evolution.depth)),
            rules: [{
              from: {
                label: String.fromCharCode(97 + (i % 26)),
                multiplicity: Math.max(1, Math.round(Math.abs(value) * 10)),
                properties: { activation: value }
              },
              to: {
                label: String.fromCharCode(97 + ((i + 1) % 26)),
                multiplicity: 1,
                properties: { activation: Math.tanh(value) }
              },
              coefficient: value
            }]
          });
        }
      }

      return evolution;
    } catch (error) {
      throw new Error(`Failed to map state to evolution: ${error.message}`);
    }
  }

  trainOutput(states, targets, regularization = 0.1) {
    try {
      const X = new Matrix(states);
      
      const bias = Matrix.ones(X.rows, 1);
      X.addColumn(bias);
      
      const Y = new Matrix(targets);
      const XtX = X.transpose().mmul(X);
      const reg = Matrix.eye(XtX.rows, XtX.columns).mul(regularization);
      const Xty = X.transpose().mmul(Y);
      
      return XtX.add(reg).solve(Xty);
    } catch (error) {
      throw new Error(`Failed to train output: ${error.message}`);
    }
  }

  predict(outputWeights) {
    try {
      const state = this.reservoirState.clone();
      state.addRow([1]); // Add bias term
      return state.transpose().mmul(outputWeights);
    } catch (error) {
      throw new Error(`Failed to predict: ${error.message}`);
    }
  }

  getState() {
    return this.reservoirState.clone();
  }

  reset() {
    this.reservoirState = new Matrix(this.reservoirSize, 1);
  }
}

export { DeepTreeEchoRelation }