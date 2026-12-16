import { rolesFor } from './submission-plan.mjs';

function teamRecordLink(repository, url) {
  if (url === undefined) return 'Not recorded';
  const prefix = `https://github.com/${repository}/`;
  const locator = /^(?:blob\/[0-9a-f]{40}\/[\w./-]+(?:#L\d+(?:-L\d+)?)?|pull\/[1-9]\d*#(?:pullrequestreview-|discussion_r|issuecomment-)[1-9]\d*)$/;
  if (!url.startsWith(prefix) || !locator.test(url.slice(prefix.length))) {
    throw new Error('team record links must point to a pinned file or PR comment in the same GitHub repository');
  }
  return url;
}

export function renderSubmission({ plan, progress }, history, links) {
  const participants = Array.from({ length: plan.teamSize }, (_, index) => index + 1);
  const complete = links.conflict && links.troubleshooting && participants.every((n) => {
    const record = progress[n];
    return record?.account && record.issue && record.pullRequest && record.reviews?.length;
  });
  const lines = [
    '# B2-2 Submission Index', '',
    complete ? 'Evidence links recorded; confirm their contents and merge status before hand-in.'
      : '**Draft:** Evidence is missing. Do not submit this as a completed collaboration record.',
    '',
    `- Repository: https://github.com/${plan.repository}`,
    `- Plan base: \`${plan.base}\``,
    `- Plan tip: \`${plan.tip}\``,
    `- Captured history tip: \`${history.head}\``,
    `- Conflict record: ${teamRecordLink(plan.repository, links.conflict)}`,
    `- Troubleshooting record: ${teamRecordLink(plan.repository, links.troubleshooting)}`,
    '',
    '## Participants',
  ];
  for (const n of participants) {
    const roles = rolesFor(plan.teamSize, n);
    const assigned = plan.commits.filter(({ role }) => roles.includes(role));
    const record = progress[n];
    lines.push('', `### Participant ${n} (${roles.length ? `slots ${roles.join(', ')}` : 'coordinator'})`, '',
      `- Assigned plan commits: ${assigned.map(({ oid }) => `\`${oid}\``).join(', ') || 'None'}`,
      `- GitHub account: ${record?.account ? `@${record.account}` : 'Not recorded'}`,
      `- Contribution head: ${record ? `\`${record.head}\`` : 'Not recorded'}`,
      `- Issue: ${record?.issue ?? 'Not recorded'}`,
      `- PR: ${record?.pullRequest ?? 'Not recorded'}`,
      `- Reviews and responses: ${record?.reviews?.join(', ') ?? 'Not recorded'}`);
  }
  lines.push('', '## Git history', '', ...(history.graph ? history.graph.split('\n').map((line) => `    ${line}`)
    : ['No commits after the plan base.']), '');
  return lines.join('\n');
}
