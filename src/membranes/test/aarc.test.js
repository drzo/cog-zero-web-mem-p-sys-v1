// Test AARCspace integration
import { AARCspace } from '../aarc.js';
import { Matrix } from 'ml-matrix';

async function testAARCspace() {
  try {
    console.log('Testing AARCspace...');
    
    // Create AARCspace instance
    const aarc = new AARCspace({
      echo: {
        reservoirSize: 50,
        spectralRadius: 0.9,
        inputScaling: 1.0
      }
    });

    // Initialize system
    await aarc.initialize();

    // Test agent creation
    console.log('\nTesting agent creation...');
    const agent = await aarc.createAgent('agent1', {
      capabilities: ['move', 'sense'],
      goals: ['explore'],
      state: { energy: 100 }
    });
    console.log('Created agent:', agent);

    // Test arena creation
    console.log('\nTesting arena creation...');
    const arena = await aarc.createArena('arena1', {
      rules: ['energy_consumption', 'movement_constraints'],
      constraints: ['min_energy: 50', 'max_speed: 10'],
      state: { size: 100 }
    });
    console.log('Created arena:', arena);

    // Test relation creation
    console.log('\nTesting relation creation...');
    const relation = await aarc.createRelation('agent1', 'arena1', 'inhabits');
    console.log('Created relation:', relation);

    // Test atom queries
    console.log('\nTesting atom queries...');
    const agents = await aarc.getAtomsByType('Agent');
    const arenas = await aarc.getAtomsByType('Arena');
    const relations = await aarc.getAtomsByType('Relation');
    
    console.log('Found agents:', agents.length);
    console.log('Found arenas:', arenas.length);
    console.log('Found relations:', relations.length);

    // Test connection check
    console.log('\nTesting connection check...');
    const connected = await aarc.areConnected('agent1', 'arena1');
    console.log('Agents connected:', connected);

    // Test Echo State Network integration
    console.log('\nTesting ESN integration...');
    
    // Create input state
    const input = new Matrix(50, 1);
    input.set(0, 0, 1); // Set first component

    // Example B-Series coefficients
    const bSeriesCoefficients = [1.0, 0.5, 0.25];

    // Evolve agent state
    const evolution = await aarc.evolveState('agent1', input, bSeriesCoefficients);
    console.log('Evolution result:', evolution);

    // Test state prediction
    console.log('\nTesting state prediction...');
    
    // Training data
    const states = [
      [1, 0, 1, 0],
      [0, 1, 0, 1],
      [1, 1, 0, 0]
    ];
    const targets = [[1], [0], [1]];

    // Train prediction
    await aarc.trainPrediction('agent1', states, targets);
    
    // Make prediction
    const prediction = await aarc.predictState('agent1');
    console.log('State prediction:', prediction);

    // Clean up
    await aarc.cleanup();
    console.log('\nAARCspace test completed successfully');

  } catch (error) {
    console.error('AARCspace test failed:', error);
  }
}

// Run the test
testAARCspace();