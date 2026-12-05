import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  calculateOfflineReadingSec,
  calculateWordBudget,
  detectActivePassThrough,
  detectTravelDirection,
  estimateWalkMinutes,
  getObservedOrNominalDuration,
  haversineMeters,
  recordStationArrival,
  resolveTransitMode,
  sanitizeExternalUrl,
  shouldSpeakNextSentence,
} from './transit';

test('haversineMeters and estimateWalkMinutes compute realistic Pune station distances', () => {
  // District Court to Shivajinagar (~700m)
  const dist = haversineMeters(18.5284, 73.8548, 18.5318, 73.8492);
  assert.ok(dist >= 600 && dist <= 800, `Expected ~700m, got ${dist}`);
  assert.equal(estimateWalkMinutes(480), 6); // 480m / 80m per min = 6 min
  assert.equal(estimateWalkMinutes(20), 1);
});

test('calculateWordBudget respects language speech rates, latency, closing reserve, and minimum clamp', () => {
  // (45 - 2.5 - 6) * 2.4 * 0.85 = 36.5 * 2.04 = 74.46 -> 74
  const enBudget = calculateWordBudget({ etaSeconds: 45, language: 'en' });
  assert.equal(enBudget, 74);

  // Marathi (2.0 wps): (45 - 2.5 - 6) * 2.0 * 0.85 = 62.05 -> 62
  const mrBudget = calculateWordBudget({ etaSeconds: 45, language: 'mr' });
  assert.equal(mrBudget, 62);

  // Hindi (2.1 wps): (45 - 2.5 - 6) * 2.1 * 0.85 = 65.15 -> 65
  const hiBudget = calculateWordBudget({ etaSeconds: 45, language: 'hi' });
  assert.equal(hiBudget, 65);

  // Clamped to minimum 12 when ETA is very short
  assert.equal(calculateWordBudget({ etaSeconds: 8, language: 'en' }), 12);
});

test('shouldSpeakNextSentence prevents cutting off mid-sentence before closing reserve', () => {
  assert.equal(shouldSpeakNextSentence(20, 8, 6), true);
  assert.equal(shouldSpeakNextSentence(10, 5, 6), false);
  assert.equal(shouldSpeakNextSentence(12, 6, 6), false);
});

test('calculateOfflineReadingSec uses words/3 seconds with 3s floor', () => {
  assert.equal(calculateOfflineReadingSec('One two three four five six seven eight nine'), 3);
  assert.equal(
    calculateOfflineReadingSec(
      'Pune Metro Pink Line connects Hinjawadi IT Park with Savitribai Phule Pune University and District Court interchange.'
    ),
    6
  );
});

test('resolveTransitMode transitions cleanly across Station (<=120m, <2.5m/s), In-Train (>=5m/s), Exit, and manual override', () => {
  assert.equal(
    resolveTransitMode({
      currentMode: 'station',
      manualOverride: null,
      speedMetersPerSec: 5.2,
      distanceToNearestStationM: 400,
      distanceToDestinationM: 2500,
      hasReachedDestination: false,
    }),
    'in_train'
  );

  assert.equal(
    resolveTransitMode({
      currentMode: 'in_train',
      manualOverride: null,
      speedMetersPerSec: 1.8,
      distanceToNearestStationM: 115,
      distanceToDestinationM: 4000,
      hasReachedDestination: false,
    }),
    'station'
  );

  assert.equal(
    resolveTransitMode({
      currentMode: 'in_train',
      manualOverride: null,
      speedMetersPerSec: 1.2,
      distanceToNearestStationM: 180,
      distanceToDestinationM: 180,
      hasReachedDestination: true,
    }),
    'exit'
  );

  assert.equal(
    resolveTransitMode({
      currentMode: 'station',
      manualOverride: 'exit',
      speedMetersPerSec: 12,
      distanceToNearestStationM: 10,
      distanceToDestinationM: 5000,
      hasReachedDestination: false,
    }),
    'exit'
  );
});

test('detectTravelDirection and detectActivePassThrough infer corridor direction and closed stops', () => {
  const stationsJson = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data/stations.json'), 'utf8')
  );
  const allStations = stationsJson.stations;
  const closedIds = new Set(['PMR-L3-15', 'PMR-L3-16', 'PMR-L3-20', 'PMR-L3-22']);
  const passThroughs = allStations.filter((s: { station_id: string }) =>
    closedIds.has(s.station_id)
  );

  // Moving from Balewadi Phata toward District Court => outbound
  const outbound = detectTravelDirection(
    18.5675,
    73.7795,
    18.555,
    73.812,
    allStations,
    'inbound'
  );
  assert.equal(outbound, 'outbound');

  // Moving from District Court toward Hinjawadi => inbound
  const inbound = detectTravelDirection(
    18.531,
    73.849,
    18.555,
    73.812,
    allStations,
    'outbound'
  );
  assert.equal(inbound, 'inbound');

  // Near Baner Gaon pass-through coordinates
  const banerGaon = passThroughs[0];
  const matched = detectActivePassThrough(
    banerGaon.station_lat,
    banerGaon.station_lng,
    passThroughs
  );
  assert.equal(matched?.station_id, banerGaon.station_id);
});

test('outbound stop-time auto-logger computes return-leg observed hop duration', () => {
  let log = { arrivals: {}, hopDurationsSec: {} };
  log = recordStationArrival(log, null, 'PMR-L3-18', 1000000);
  log = recordStationArrival(log, 'PMR-L3-18', 'PMR-L3-19', 1000000 + 132000);

  const inboundLookup = getObservedOrNominalDuration(log, 'PMR-L3-19', 'PMR-L3-18', 125);
  assert.equal(inboundLookup.source, 'observed_outbound');
  assert.equal(inboundLookup.durationSec, 132);

  const fallbackLookup = getObservedOrNominalDuration(log, 'PMR-L3-01', 'PMR-L3-02', 125);
  assert.equal(fallbackLookup.source, 'nominal_timetable');
  assert.equal(fallbackLookup.durationSec, 125);
});

test('sanitizeExternalUrl blocks unsafe javascript/data schemes and allows https', () => {
  assert.equal(sanitizeExternalUrl('https://www.google.com/maps'), 'https://www.google.com/maps');
  assert.equal(sanitizeExternalUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeExternalUrl('data:text/html,<h1>x</h1>'), null);
});

test('Pink Line data integrity: 23 total stations, 19 operational, 4 closed pass-throughs, 18 segments', () => {
  const stationsJson = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data/stations.json'), 'utf8')
  );
  const linesJson = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data/lines.json'), 'utf8')
  );
  const segmentsJson = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'data/segments.json'), 'utf8')
  );

  assert.equal(stationsJson.stations.length, 23);
  const pink = linesJson.lines.find((l: { line_id: string }) => l.line_id === 'PMR-L3');
  assert.equal(pink.operational_station_ids.length, 19);
  assert.deepEqual(pink.closed_pass_through_ids, [
    'PMR-L3-15',
    'PMR-L3-16',
    'PMR-L3-20',
    'PMR-L3-22',
  ]);
  const pinkSegments = segmentsJson.segments.filter(
    (s: { line_id: string }) => s.line_id === 'PMR-L3'
  );
  assert.equal(pinkSegments.length, 18);
});
