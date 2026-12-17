export function rolesFor(size, participant) {
  if (![3, 4, 5].includes(size)) throw new Error('team size must be 3, 4, or 5');
  if (!Number.isInteger(participant) || participant < 1 || participant > size) {
    throw new Error(`participant must be between 1 and ${size}`);
  }
  if (participant === 1) return [];
  if (size === 3) return [participant, participant + 2];
  if (size === 4 && participant === 2) return [2, 5];
  return [participant];
}

export function commitRole(oid, trailers) {
  if (trailers === '') return null;
  const values = trailers.replace(/\n$/, '').split('\n');
  if (values.length !== 1 || !/^[2-5]$/.test(values[0])) {
    throw new Error(`${oid} must have at most one B2-2-Role trailer, with a value from 2 to 5`);
  }
  return Number(values[0]);
}

export const isOid = (oid) => typeof oid === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(oid);
export const isRepository = (repo) => typeof repo === 'string' && /^[\w-]+\/[\w.-]+$/.test(repo)
  && !repo.endsWith('/.') && !repo.endsWith('/..');
export const participantBranch = (participant) => `feature/b2-2/participant-${participant}`;

const paths = {
  issue: /^\/issues\/[1-9]\d*$/,
  pullRequest: /^\/pull\/[1-9]\d*$/,
};

function evidenceLink(repository, kind, url) {
  const prefix = `https://github.com/${repository}`;
  if (typeof url !== 'string' || !url.startsWith(`${prefix}/`) || !paths[kind].test(url.slice(prefix.length))) {
    throw new Error(`${kind} must link to the same GitHub repository (${repository})`);
  }
  return url;
}

export function issueNumber(repository, url) {
  return evidenceLink(repository, 'issue', url).split('/').at(-1);
}

export function pullRequestLink(repository, url) {
  return evidenceLink(repository, 'pullRequest', url);
}
