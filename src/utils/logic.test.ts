import test from 'node:test';
import assert from 'node:assert/strict';
import { computeLightingState, getPhaseFromHour, groundHeightAt } from './environmentTime';
import { executeTerminalCommand, getAutocompleteSuggestion } from './terminalEngine';
import { filterNetworkDevices, filterServices, generateDeterministicSeries } from './filters';
import {
  INITIAL_CONTAINERS,
  INITIAL_NETWORK_DEVICES,
  INITIAL_SERVICES,
  INITIAL_STORAGE_POOLS,
  INITIAL_WORKLOADS,
} from '../data/homelabData';

test('getPhaseFromHour maps all five day/night phases accurately', () => {
  assert.equal(getPhaseFromHour(6.5), 'morning');
  assert.equal(getPhaseFromHour(12.0), 'day');
  assert.equal(getPhaseFromHour(17.5), 'sunset');
  assert.equal(getPhaseFromHour(19.5), 'bluehour');
  assert.equal(getPhaseFromHour(23.0), 'night');
  assert.equal(getPhaseFromHour(2.0), 'night');
});

test('computeLightingState coordinates dark theme and lantern brightness smoothly', () => {
  const day = computeLightingState(12.5);
  const sunset = computeLightingState(17.5);
  const night = computeLightingState(23.0);

  assert.equal(day.isDarkTheme, false);
  assert.equal(sunset.isDarkTheme, false);
  assert.equal(night.isDarkTheme, true);

  assert.ok(night.lanternIntensity > sunset.lanternIntensity);
  assert.ok(sunset.lanternIntensity > day.lanternIntensity);
  assert.ok(night.starOpacity > 0.8);
  assert.equal(day.starOpacity, 0);
});

test('groundHeightAt keeps central courtyard elevated and river channel carved below 0', () => {
  const fortressHeight = groundHeightAt(0, -4);
  const riverHeight = groundHeightAt(0, 11);
  const mountainHeight = groundHeightAt(0, -42);

  assert.ok(fortressHeight > 1.0, `Expected fortress plateau > 1.0, got ${fortressHeight}`);
  assert.ok(riverHeight < 0, `Expected river channel < 0, got ${riverHeight}`);
  assert.ok(mountainHeight > fortressHeight, 'Expected rear mountain higher than courtyard');
});

test('terminalEngine runs qm list, pct list, docker ps, and autocomplete', () => {
  const ctx = {
    workloads: INITIAL_WORKLOADS,
    containers: INITIAL_CONTAINERS,
    storagePools: INITIAL_STORAGE_POOLS,
    devices: INITIAL_NETWORK_DEVICES,
    targetHost: 'kaminari-fuji',
  };

  const qmResult = executeTerminalCommand('qm list', ctx);
  assert.ok(qmResult.output.some((line) => line.includes('kaminari-docker-core')));

  const pctResult = executeTerminalCommand('pct list', ctx);
  assert.ok(pctResult.output.some((line) => line.includes('authentik-idp')));

  const dockerResult = executeTerminalCommand('docker ps', ctx);
  assert.ok(dockerResult.output.some((line) => line.includes('immich-server')));

  const clearResult = executeTerminalCommand('clear', ctx);
  assert.equal(clearResult.clear, true);

  assert.equal(getAutocompleteSuggestion('qm l'), 'qm list');
});

test('filterServices and filterNetworkDevices handle queries and categories', () => {
  assert.equal(INITIAL_SERVICES.length, 28);
  const securityServices = filterServices(INITIAL_SERVICES, '', 'Security', false);
  assert.ok(securityServices.length >= 4);
  assert.ok(securityServices.every((s) => s.category === 'Security'));

  const pinned = filterServices(INITIAL_SERVICES, 'immich', 'All', true);
  assert.equal(pinned.length, 1);
  assert.equal(pinned[0].name, 'Immich');

  const pveDevice = filterNetworkDevices(INITIAL_NETWORK_DEVICES, '192.168.0.113', 'infra');
  assert.equal(pveDevice.length, 1);
  assert.equal(pveDevice[0].hostname, 'kaminari-fuji-pve');

  const series = generateDeterministicSeries('24h', 28, 55, 8);
  assert.equal(series.length, 24);
});
