// Test membrane computing integration
import { createSimpleMembraneSystem } from './examples/simple.js';
import { WebContainerMembraneRunner } from './webcontainer.js';

async function testMembranes() {
  try {
    // Test basic membrane system
    console.log('Testing basic membrane system...');
    const { system, membraneId } = await createSimpleMembraneSystem();
    
    // Evolve the system a few times
    for (let i = 0; i < 3; i++) {
      console.log(`Evolution step ${i + 1}:`);
      await system.evolve(membraneId);
      const config = await system.getConfiguration(membraneId);
      console.log(config);
    }

    // Test WebContainer integration
    console.log('\nTesting WebContainer integration...');
    const runner = new WebContainerMembraneRunner();
    
    const rules = `
      @model(transition)
      def test() {
        @mu = [ ]'1;
        @ms(1) = a, b;
        [a]'1 --> [b]'1;
        [b]'1 --> [c]'1;
      }
    `;

    const result = await runner.runMembrane(rules);
    console.log('WebContainer execution result:', result);
    
    await runner.cleanup();
    
  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Run tests
testMembranes();