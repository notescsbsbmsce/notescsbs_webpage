const siteBase = (process.env.NOTESCSBS_SITE_URL || 'https://notescsbs.vercel.app').replace(/\/$/, '');
const endpoint = siteBase + '/api/catalog?';

async function get(params) {
  const res = await fetch(endpoint + new URLSearchParams(params), {
    redirect: 'error',
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok) throw Error('Catalogue unavailable');
  const { data } = await res.json();
  return data;
}

let cache;

function mapSyllabi(semester, sem, files, notices) {
  return [
    ...files.filter((f) => f.semester_id === sem.id).map((f) => ({ ...f, origin: 'scheme' })),
    ...notices
      .filter(
        (n) =>
          n.type?.trim().toLowerCase() === 'syllabus' &&
          new RegExp('sem(?:ester)?\\s*' + semester + '\\b', 'i').test(
            n.title + ' ' + (n.description || '')
          )
      )
      .map((n) => ({ ...n, origin: 'notice' })),
  ]
    .filter((f) => f.file_url)
    .map((f) => ({
      id: f.origin + '-' + semester + '-' + f.id,
      title: f.title,
      subject: sem.name,
      code: f.scheme || 'CSBS',
      semester,
      type: 'syllabus',
      categories: ['syllabus'],
      year: null,
      unit: null,
      file_url: f.file_url,
      url: siteBase + '/' + (f.origin === 'scheme' ? 'syllabus' : 'notices?notice=' + f.id),
    }));
}

export const website = {
  async syllabi(semester) {
    const [semesters, files, notices] = await Promise.all([
      get({ type: 'semesters' }),
      get({ type: 'syllabi' }),
      get({ type: 'notices' }),
    ]);
    if (semester != null) {
      const sem = semesters.find((s) => s.order === semester);
      return sem ? mapSyllabi(semester, sem, files, notices) : [];
    }
    return semesters.flatMap((sem) => mapSyllabi(sem.order, sem, files, notices));
  },
  async subjects() {
    if (cache?.until > Date.now()) return cache.data;
    const semesters = await get({ type: 'semesters' });
    const groups = await Promise.all(
      semesters.map(async (sem) => {
        const subjects = await get({ type: 'subjects', semesterId: sem.id, order: sem.order });
        return subjects.map(({ id, name, code, is_lab, subject_type }) => ({
          id,
          name,
          code,
          is_lab,
          subject_type,
          semesters: { order: sem.order },
        }));
      })
    );
    const data = groups.flat();
    cache = { data, until: Date.now() + 300000 };
    return data;
  },
  async resources(matches, year) {
    if (matches.length > 16) throw Error('Narrow the search');
    const results = await Promise.all(matches.map((s) => get({ type: 'subject', id: s.id })));
    return results
      .flatMap((s) => s?.resources || [])
      .filter((r) => !year || r.year === year)
      .sort((a, b) => (b.year || 0) - (a.year || 0) || b.id - a.id);
  },
  async item(_index, subjectId, rid) {
    const s = await get({ type: 'subject', id: subjectId });
    const r = s?.resources?.find((x) => x.id === rid && x.subject_id === subjectId);
    return r ? [{ ...r, subjects: s }] : [];
  },
  notices: () => get({ type: 'notices' }),
};
