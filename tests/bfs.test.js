'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { BfsSearch, findShortestPath } = require('../src/bfs.js');

const campus = {
  Gate: ['Admin', 'Cafe'],
  Admin: ['Gate', 'Library'],
  Cafe: ['Gate', 'Lab'],
  Library: ['Admin', 'Lab'],
  Lab: ['Cafe', 'Library'],
  Isolated: []
};

test('finds a shortest path and reports edge distance', () => {
  const result = findShortestPath(campus, 'Gate', 'Library');
  assert.equal(result.status, 'found');
  assert.deepEqual(result.path, ['Gate', 'Admin', 'Library']);
  assert.equal(result.distance, 2);
});

test('returns a zero-edge path when source and destination are identical', () => {
  const result = findShortestPath(campus, 'Gate', 'Gate');
  assert.equal(result.status, 'found');
  assert.deepEqual(result.path, ['Gate']);
  assert.equal(result.distance, 0);
});

test('returns no path for disconnected locations', () => {
  const result = findShortestPath(campus, 'Gate', 'Isolated');
  assert.equal(result.status, 'unreachable');
  assert.equal(result.path, null);
  assert.equal(result.distance, null);
});

test('stepwise search uses a FIFO queue and records parents for path reconstruction', () => {
  const search = new BfsSearch(campus, 'Gate', 'Library');
  const firstStep = search.step();
  assert.equal(firstStep.current, 'Gate');
  assert.deepEqual(firstStep.discovered, ['Admin', 'Cafe']);
  assert.deepEqual(search.pending, ['Admin', 'Cafe']);
  search.step();
  assert.deepEqual(search.pending, ['Cafe', 'Library']);
  const result = search.runToCompletion();
  assert.deepEqual(result.path, ['Gate', 'Admin', 'Library']);
  assert.deepEqual(result.visitedOrder, ['Gate', 'Admin']);
});

test('rejects a start or destination that is not in the graph', () => {
  assert.throws(() => new BfsSearch(campus, 'Missing', 'Gate'), /Unknown start location/);
  assert.throws(() => new BfsSearch(campus, 'Gate', 'Missing'), /Unknown destination/);
});
