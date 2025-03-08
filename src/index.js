import { MembraneSystem } from './membranes/index.js';
import { WebContainerMembraneRunner } from './membranes/webcontainer.js';
import { AgentCommunicationMembrane } from './membranes/communication.js';
import { ParallelProcessingMembrane } from './membranes/parallel.js';
import { PatternMatchingMembrane } from './membranes/pattern.js';
import { StateSyncMembrane } from './membranes/state.js';
import { AARSystem } from './membranes/aar.js';
import { PrologAARSystem } from './membranes/prolog.js';
import { DeepTreeEchoRelation } from './membranes/echo.js';
import { AARCspace } from './membranes/aarc.js';

// Export all membrane computing components
export {
  MembraneSystem,
  WebContainerMembraneRunner,
  AgentCommunicationMembrane,
  ParallelProcessingMembrane,
  PatternMatchingMembrane,
  StateSyncMembrane,
  AARSystem,
  PrologAARSystem,
  DeepTreeEchoRelation,
  AARCspace
};