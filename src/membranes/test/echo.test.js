// Test Deep Tree Echo State Network with P-System Reservoirs
import { DeepTreeEchoRelation } from '../echo.js';

async function testEchoRelation() {
  try {
    console.log('Testing Deep Tree Echo State Network...');
    
    // Create echo state network
    const echo = new DeepTreeEchoRelation({
      reservoirSize: 50,
      spectralRadius: 0.9,
      inputScaling: 1.0
    });

    // Test membrane to state mapping
    console.log('\nTesting membrane to state mapping...');
    const membraneConfig = {
      depth: 2,
      objects: [
        { label: 'a', multiplicity: 2, properties: { type: 'input' } },
        { label: 'b', multiplicity: 1, properties: { type: 'hidden' } }
      ],
      children: [{
        depth: 1,
        objects: [
          { label: 'c', multiplicity: 1, properties: { type: 'output' } }
        ],
        children: []
      }]
    };

    const state = echo.mapMembraneToState(membraneConfig);
    console.log('Initial state shape:', state.rows, 'x', state.columns);

    // Test state update with B-Series
    console.log('\nTesting state update...');
    const input = state.clone().mul(0.5);
    const bSeriesCoefficients = [1.0, 0.5, 0.25]; // Example coefficients
    
    const newState = echo.updateState(input, bSeriesCoefficients);
    console.log('Updated state shape:', newState.rows, 'x', newState.columns);

    // Test state to evolution mapping
    console.log('\nTesting state to evolution mapping...');
    const evolution = echo.mapStateToEvolution(newState);
    console.log('Evolution depth:', evolution.depth);
    console.log('Evolution steps:', evolution.steps.length);

    // Test output training
    console.log('\nTesting output training...');
    const states = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 1, 0, 0]
    ];
    const targets = [[1], [0], [1]];
    
    const outputWeights = echo.trainOutput(states, targets);
    console.log('Output weights shape:', outputWeights.rows, 'x', outputWeights.columns);

    // Test prediction
    console.log('\nTesting prediction...');
    const prediction = echo.predict(outputWeights);
    console.log('Prediction shape:', prediction.rows, 'x', prediction.columns);

    // Reset network
    echo.reset();
    console.log('\nNetwork reset successfully');

    console.log('\nEcho State Network test completed successfully');

  } catch (error) {
    console.error('Echo State Network test failed:', error);
  }
}

// Run the test
testEchoRelation();