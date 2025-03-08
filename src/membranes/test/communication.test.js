// Test membrane-based agent communication
import { AgentCommunicationMembrane } from '../communication.js';

async function testAgentCommunication() {
  const communication = new AgentCommunicationMembrane();

  try {
    // Create membranes for two agents
    console.log('Creating agent membranes...');
    await communication.createAgentMembrane('agent1');
    await communication.createAgentMembrane('agent2');

    // Test regular message passing
    console.log('\nTesting regular message passing...');
    await communication.sendMessage('agent1', 'agent2', {
      type: 'request',
      content: 'Hello from Agent 1'
    });

    // Test urgent message passing
    console.log('\nTesting urgent message passing...');
    await communication.sendMessage('agent2', 'agent1', {
      type: 'response',
      content: 'Urgent reply from Agent 2',
      priority: 'high'
    }, true);

    // Check messages
    console.log('\nChecking received messages:');
    const agent1Messages = await communication.getMessages('agent1');
    const agent2Messages = await communication.getMessages('agent2');

    console.log('Agent 1 messages:', agent1Messages);
    console.log('Agent 2 messages:', agent2Messages);

    // Cleanup
    await communication.cleanup();
    console.log('\nTest completed successfully');

  } catch (error) {
    console.error('Test failed:', error);
    await communication.cleanup();
  }
}

// Run the test
testAgentCommunication();