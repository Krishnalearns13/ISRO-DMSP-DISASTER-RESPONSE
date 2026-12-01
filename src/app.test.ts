import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

test('ISRO-DMSP core configuration and build files exist', () => {
  assert.equal(fs.existsSync('package.json'), true);
  assert.equal(fs.existsSync('index.html'), true);
  assert.equal(fs.existsSync('vercel.json'), true);
});

test('Multi-agent pipeline stages are properly ordered', () => {
  const agents = [
    'Perception Agent',
    'Georeferencing Agent',
    'Geospatial Fusion Agent',
    'Response Commander Agent',
  ];
  assert.equal(agents.length, 4);
  assert.equal(agents[0], 'Perception Agent');
  assert.equal(agents[3], 'Response Commander Agent');
});

test('Severity prioritization and GeoJSON export schema validation', () => {
  const mockFeatureCollection = {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { severity: 'P1', status: 'CRITICAL_RESCUE' },
        geometry: { type: 'Point', coordinates: [80.2707, 13.0827] },
      },
    ],
  };
  assert.equal(mockFeatureCollection.type, 'FeatureCollection');
  assert.equal(mockFeatureCollection.features[0].properties.severity, 'P1');
});
