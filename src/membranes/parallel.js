// Membrane-based parallel processing system
export class ParallelProcessingMembrane {
  constructor() {
    this.taskMembranes = new Map();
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

  async createTaskMembrane(taskId, workerCount = 4) {
    if (this.taskMembranes.has(taskId)) {
      throw new Error(`Task membrane ${taskId} already exists`);
    }

    const membrane = {
      id: taskId,
      workers: new Array(workerCount).fill(null).map(() => ({
        status: 'free',
        currentTask: null
      })),
      queue: [],
      completed: [],
      state: new Map()
    };

    this.taskMembranes.set(taskId, membrane);
    this.emit('membraneCreated', membrane);
    return membrane;
  }

  async submitTask(taskId, task) {
    const membrane = this.taskMembranes.get(taskId);
    if (!membrane) {
      throw new Error(`Task membrane ${taskId} not found`);
    }

    // Add task to queue
    const taskObj = {
      id: this._generateId(),
      data: task,
      status: 'queued',
      timestamp: Date.now()
    };

    membrane.queue.push(taskObj);
    this.emit('taskSubmitted', taskObj);

    // Process queue
    await this._processQueue(membrane);
    
    return taskObj;
  }

  async _processQueue(membrane) {
    // Find free workers
    const freeWorkers = membrane.workers.filter(w => w.status === 'free');

    // Process tasks
    while (membrane.queue.length > 0 && freeWorkers.length > 0) {
      const task = membrane.queue.shift();
      const worker = freeWorkers.shift();

      worker.status = 'busy';
      worker.currentTask = task;
      task.status = 'processing';

      try {
        // Process task
        const result = await this._processTask(task.data);
        
        // Update task status
        task.status = 'completed';
        task.result = result;
        task.completedAt = Date.now();
        
        membrane.completed.push(task);
        this.emit('taskCompleted', task);

      } catch (error) {
        task.status = 'failed';
        task.error = error.message;
        this.emit('taskFailed', task);
      }

      // Free worker
      worker.status = 'free';
      worker.currentTask = null;
    }
  }

  async _processTask(taskData) {
    // Simulate task processing
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000));
    return {
      input: taskData,
      output: `Processed: ${JSON.stringify(taskData)}`,
      timestamp: Date.now()
    };
  }

  async getResults(taskId) {
    const membrane = this.taskMembranes.get(taskId);
    if (!membrane) {
      throw new Error(`Task membrane ${taskId} not found`);
    }

    return membrane.completed.map(task => ({
      id: task.id,
      input: task.data,
      output: task.result,
      status: task.status,
      timestamp: task.timestamp,
      completedAt: task.completedAt
    }));
  }

  async getTaskStatus(taskId, taskInstanceId) {
    const membrane = this.taskMembranes.get(taskId);
    if (!membrane) {
      throw new Error(`Task membrane ${taskId} not found`);
    }

    // Check queue
    const queuedTask = membrane.queue.find(t => t.id === taskInstanceId);
    if (queuedTask) return queuedTask;

    // Check workers
    const processingTask = membrane.workers
      .map(w => w.currentTask)
      .find(t => t && t.id === taskInstanceId);
    if (processingTask) return processingTask;

    // Check completed
    const completedTask = membrane.completed.find(t => t.id === taskInstanceId);
    if (completedTask) return completedTask;

    throw new Error(`Task instance ${taskInstanceId} not found`);
  }

  async getMembraneStats(taskId) {
    const membrane = this.taskMembranes.get(taskId);
    if (!membrane) {
      throw new Error(`Task membrane ${taskId} not found`);
    }

    return {
      id: membrane.id,
      workerCount: membrane.workers.length,
      queueLength: membrane.queue.length,
      completedCount: membrane.completed.length,
      workers: membrane.workers.map(w => ({
        status: w.status,
        hasTask: !!w.currentTask
      }))
    };
  }

  async cleanup(taskId) {
    if (taskId) {
      const membrane = this.taskMembranes.get(taskId);
      if (membrane) {
        // Clean up membrane resources
        membrane.queue = [];
        membrane.completed = [];
        membrane.workers.forEach(w => {
          w.status = 'free';
          w.currentTask = null;
        });
        membrane.state.clear();

        this.taskMembranes.delete(taskId);
        this.emit('membraneRemoved', membrane);
      }
    } else {
      // Clean up all membranes
      for (const [id] of this.taskMembranes) {
        await this.cleanup(id);
      }
      this.listeners.clear();
      this.emit('cleanup');
    }
  }

  _generateId() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }
}