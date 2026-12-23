// Test cases for glasshaus-alerts-card (see scripts/test-cards.ts).
import type { TestCase } from '../../types.ts';

const own = (severity: string) => ({ entity: 'sun.sun', message: 'Water under the sink', severity });

export default [
  { name: 'one line, several alerts', config: { one_line: true }, contains: ['alerts', 'Low battery'] },
  { name: 'one line, a single alert', config: { one_line: true, auto: false, alerts: [own('warning')] }, contains: ['Water under the sink'] },
  { name: 'one line, a critical alert keeps its words', config: { one_line: true, alerts: [own('critical')] }, contains: ['Water under the sink', 'others'] },
] satisfies TestCase[];
