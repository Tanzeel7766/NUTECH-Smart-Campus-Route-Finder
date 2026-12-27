(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    root.CampusBFS = api;
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  class BfsSearch {
    constructor(graph, start, goal) {
      if (!graph || typeof graph !== 'object') {
        throw new TypeError('Graph must be an adjacency-list object.');
      }
      if (!Object.prototype.hasOwnProperty.call(graph, start)) {
        throw new RangeError(`Unknown start location: ${start}`);
      }
      if (!Object.prototype.hasOwnProperty.call(graph, goal)) {
        throw new RangeError(`Unknown destination: ${goal}`);
      }

      this.graph = graph;
      this.start = start;
      this.goal = goal;
      this.queue = [start];
      this.head = 0;
      this.visited = new Set([start]);
      this.parent = new Map([[start, null]]);
      this.current = null;
      this.status = 'searching';
      this.path = null;
      this.visitedOrder = [];
      this.startedAt = performance.now();
      this.elapsedTime = 0;
      this.executionTime = null;

      if (start === goal) {
        this.path = [start];
        this.status = 'found';
        this.executionTime = performance.now() - this.startedAt;
      }
    }

    get pending() {
      return this.queue.slice(this.head);
    }

    step() {
      if (this.status !== 'searching') {
        return { done: true, current: this.current, discovered: [] };
      }

      if (this.head >= this.queue.length) {
        this.status = 'unreachable';
        this.executionTime = this.elapsedTime;
        return { done: true, current: this.current, discovered: [] };
      }

      const stepStartedAt = performance.now();
      this.current = this.queue[this.head];
      this.head += 1;
      this.visitedOrder.push(this.current);
      const discovered = [];

      for (const neighbor of this.graph[this.current] || []) {
        if (this.visited.has(neighbor)) continue;
        this.visited.add(neighbor);
        this.parent.set(neighbor, this.current);
        this.queue.push(neighbor);
        discovered.push(neighbor);

        if (neighbor === this.goal) {
          this.path = this.reconstructPath();
          this.status = 'found';
          break;
        }
      }

      this.elapsedTime += performance.now() - stepStartedAt;
      if (this.status === 'searching' && this.head >= this.queue.length) {
        this.status = 'unreachable';
      }
      if (this.status !== 'searching') {
        this.executionTime = this.elapsedTime;
      }

      return {
        done: this.status !== 'searching',
        current: this.current,
        discovered,
        status: this.status
      };
    }

    runToCompletion() {
      while (this.status === 'searching') this.step();
      return this.result();
    }

    reconstructPath() {
      if (!this.parent.has(this.goal)) return null;
      const path = [];
      for (let node = this.goal; node !== null; node = this.parent.get(node)) {
        path.push(node);
      }
      return path.reverse();
    }

    result() {
      return {
        status: this.status,
        path: this.path ? [...this.path] : null,
        distance: this.path ? this.path.length - 1 : null,
        visited: new Set(this.visited),
        visitedOrder: [...this.visitedOrder],
        executionTime: this.executionTime
      };
    }
  }

  function findShortestPath(graph, start, goal) {
    return new BfsSearch(graph, start, goal).runToCompletion();
  }

  return { BfsSearch, findShortestPath };
}));
