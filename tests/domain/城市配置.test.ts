import { test } from 'node:test';
import assert from 'node:assert/strict';
import { 罪恶都市地名, 罪恶都市标签 } from '../../client/world/js/vice-city-names.js';

test('罪恶都市地名_替换主要纽约地标', () => {
  assert.equal(罪恶都市地名('Empire State Building'), 'Vice City Tower');
  assert.equal(罪恶都市地名('Central Park'), 'Vice City Greenbelt');
  assert.equal(罪恶都市地名('Times Square'), 'Lumina Square');
  assert.equal(罪恶都市地名('Hudson River'), 'Vice City Bay');
});

test('罪恶都市标签_替换组合地名和街道描述', () => {
  assert.equal(罪恶都市标签('Empire State Building · 5th Ave & 34th St'), 'Vice City Tower · 5th Ave & 34th St');
  assert.equal(罪恶都市标签('Central Park · near 59th St'), 'Vice City Greenbelt · near 59th St');
  assert.equal(罪恶都市标签('New York Harbor'), 'Vice City Harbor');
});

test('罪恶都市地名_未知地名保持原值', () => {
  assert.equal(罪恶都市地名('Ocean Drive'), 'Ocean Drive');
});
