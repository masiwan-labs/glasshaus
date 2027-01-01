// Test cases for glasshaus-weather-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

export default [
  { name: 'compact, with the next hours', config: { entity: 'weather.home', compact: true, show_daily: true }, contains: ['Paris', 'Partly cloudy', '6°', '8° / 2°', ':00'] },
  { name: 'compact, with the next days', config: { entity: 'weather.home', compact: true, show_hourly: false, show_daily: true }, contains: ['Partly cloudy', '9° / 3°'] },
  { name: 'compact, one line', config: { entity: 'weather.home', compact: true, show_hourly: false }, contains: ['Paris', 'Partly cloudy', '6°'] },
  { name: 'chosen background', config: { entity: 'weather.home', scene: 'sea' }, contains: ['Paris', '6°'], draws: ['.h svg.wx'], hides: ['ha-icon'] },
  { name: 'unknown background: the sky', config: { entity: 'weather.home', scene: 'moon' }, contains: ['Paris', '6°'] },
  { name: 'entity missing', config: { compact: true }, error: 'entity' },
] satisfies TestCase[];
