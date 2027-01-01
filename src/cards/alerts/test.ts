// Test cases for glasshaus-alerts-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

const own = (severity: string) => ({ entity: 'sun.sun', message: 'Water under the sink', severity });

export default [
  { name: 'one line, several alerts', config: { one_line: true }, contains: ['alerts', 'Low battery'], draws: ['.pack .sum'], hides: ['.al.card'] },
  { name: 'one line, a single alert', config: { one_line: true, auto: false, alerts: [own('warning')] }, contains: ['Water under the sink'] },
  { name: 'one line, a critical alert keeps its words', config: { one_line: true, alerts: [own('critical')] }, contains: ['Water under the sink', 'others'] },
  { name: 'one line for all the batteries', config: { battery_threshold: 95 }, contains: ['batteries to change'] },
] satisfies TestCase[];
