// Test membrane system integration
import { ParallelProcessingMembrane } from '../parallel.js';
import { PatternMatchingMembrane } from '../pattern.js';
import { StateSyncMembrane } from '../state.js';
import { AgentCommunicationMembrane } from '../communication.js';

async function testMembraneIntegration() {
  // Initialize all membrane systems
  const parallel = new ParallelProcessingMembrane();
  const pattern = new PatternMatchingMembrane();
  const state = new StateSyncMembrane();
  const communication = new AgentCommunicationMembrane();

  try {
    // Test parallel processing
    console.log('Testing parallel processing...');
    const taskId = 'test-task';
    await parallel.createTaskMembrane(taskId, 2);
    
    await parallel.submitTask(taskId, { type: 'calculation', data: 42 });
    await parallel.submitTask(taskId, { type: 'calculation', data: 84 });
    
    const results = await parallel.getResults(taskId);
    console.log('Parallel processing results:', results);

    // Test pattern matching
    console.log('\nTesting pattern matching...');
    const patternId = 'test-pattern';
    await pattern.createPattern(patternId, [
      { pattern: 'urgent', action: 'priority' },
      { pattern: 'normal', action: 'standard' }
    ]);

    const match1 = await pattern.matchMessage(patternId, { type: 'urgent', data: 'test' });
    const match2 = await pattern.matchMessage(patternId, { type: 'normal', data: 'test' });
    
    console.log('Pattern matching results:', { match1, match2 });

    // Test state synchronization
    console.log('\nTesting state synchronization...');
    const stateId = 'test-state';
    await state.createStateMembrane(stateId, { counter: 0 });
    
    await state.updateState(stateId, { counter: 1 });
    await state.updateState(stateId, { counter: 2 });
    
    const currentState = await state.getState(stateId);
    const stateHistory = await state.getHistory(stateId);
    
    console.log('Current state:', currentState);
    console.log('State history:', stateHistory);

    // Test integration with agent communication
    console.log('\nTesting integrated communication...');
    await communication.createAgentMembrane('agent1');
    await communication.createAgentMembrane('agent2');

    // Send message and update state
    await communication.sendMessage('agent1', 'agent2', { type: 'update', data: { counter: 3 } });
    await state.updateState(stateId, { counter: 3 });

    const finalState = await state.getState(stateId);
    const messages = await communication.getMessages('agent2');

    console.log('Final state:', finalState);
    console.log('Communication messages:', messages);

    // Cleanup
    await parallel.cleanup();
    await pattern.cleanup();
    await state.cleanup();
    await communication.cleanup();
    
    console.log('\nIntegration test completed successfully');

  } catch (error) {
    console.error('Integration test failed:', error);
    // Cleanup on error
    await parallel.cleanup();
    await pattern.cleanup();
    await state.cleanup();
    await communication.cleanup();
  }
}

// Run the integration test
testMembraneIntegration();