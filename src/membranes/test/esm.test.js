import { ESMMembraneSystem } from '../esm.js';

async function testESMSystem() {
  const system = new ESMMembraneSystem();

  try {
    console.log('Creating ESM agents...');
    
    // Create test agents
    const agent1 = await system.createAgent('agent1');
    const agent2 = await system.createAgent('agent2');

    // Test pattern matching
    console.log('\nTesting pattern matching...');
    await agent1.addPattern(
      message => message.type === 'greeting',
      async message => `Hello from agent1! Got: ${message.content}`
    );

    const matchResult = await agent1.matchMessage({
      type: 'greeting',
      content: 'Hi there!'
    });
    console.log('Pattern match result:', matchResult);

    // Test task execution
    console.log('\nTesting task execution...');
    const taskResult = await agent2.execute(
      async (x, y) => x + y,
      5,
      7
    );
    console.log('Task execution result:', taskResult);

    // Test parallel processing
    console.log('\nTesting parallel processing...');
    const tasks = [
      agent1.execute(async () => 'Task 1 complete'),
      agent2.execute(async () => 'Task 2 complete')
    ];
    const results = await Promise.all(tasks);
    console.log('Parallel results:', results);

    // Cleanup
    await system.cleanup();
    console.log('\nTest completed successfully');

  } catch (error) {
    console.error('Test failed:', error);
    await system.cleanup();
  }
}

// Run the test
testESMSystem();