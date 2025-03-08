// Test P-System and B-Series relation mapping
import { AARRelation } from '../relation.js';

async function testRelation() {
  try {
    console.log('Testing AAR Relation System...');
    
    const relation = new AARRelation();

    // Test relation creation
    console.log('\nCreating test relation...');
    const testRelation = relation.createRelation('agent1', 'arena1', {
      orderToDepth: true,
      nodesToObjects: true,
      structureToHierarchy: true
    });
    console.log('Created relation:', testRelation);

    // Test B-Series tree to P-System membrane mapping
    console.log('\nTesting tree to membrane mapping...');
    const tree = {
      depth: 2,
      nodes: [
        { label: 'a', degree: 2, properties: { type: 'root' } },
        { label: 'b', degree: 1, properties: { type: 'leaf' } }
      ],
      children: [
        {
          depth: 1,
          nodes: [{ label: 'c', degree: 1, properties: { type: 'leaf' } }],
          children: []
        }
      ]
    };

    const membraneConfig = relation.mapTreeToMembrane(tree);
    console.log('Membrane configuration:', membraneConfig);

    // Test P-System evolution to B-Series composition mapping
    console.log('\nTesting evolution to composition mapping...');
    const evolution = {
      depth: 2,
      steps: [
        {
          depth: 1,
          rules: [
            {
              from: { label: 'a', multiplicity: 2, properties: { type: 'root' } },
              to: { label: 'b', multiplicity: 1, properties: { type: 'leaf' } },
              coefficient: 0.5
            }
          ]
        }
      ]
    };

    const composition = relation.mapEvolutionToComposition(evolution);
    console.log('B-Series composition:', composition);

    // Test coefficient calculation
    console.log('\nTesting coefficient calculation...');
    const coefficients = relation.calculateCoefficients(evolution);
    console.log('Calculated coefficients:', coefficients);

    // Clean up
    relation.cleanup();
    console.log('\nRelation test completed successfully');

  } catch (error) {
    console.error('Relation test failed:', error);
  }
}

// Run the test
testRelation();