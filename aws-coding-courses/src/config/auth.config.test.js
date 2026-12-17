// The session cookie's domain follows the address the page was opened on, so
// one build serves both aws-study-flashcards-app.com and levelupstudyhub.com.
// auth.config.js is the same file in all seven apps; this test covers the copy here.
import { describe, expect, it } from 'vitest';
import { cookieDomainFor, onThisName, isStudyHubAddress, NEW_NAME_SUBDOMAINS, SITE_SUBDOMAINS } from './auth.config';

describe('cookieDomainFor', () => {
  it('uses the new name for the new name and its subdomains', () => {
    for (const host of ['levelupstudyhub.com', 'cloud.levelupstudyhub.com', 'typescript.levelupstudyhub.com', 'www.levelupstudyhub.com']) {
      expect(cookieDomainFor(host)).toBe('.levelupstudyhub.com');
    }
  });

  it('keeps the old name for the old name and its subdomains', () => {
    for (const host of ['aws-study-flashcards-app.com', 'cloud.aws-study-flashcards-app.com', 'bash.aws-study-flashcards-app.com']) {
      expect(cookieDomainFor(host)).toBe('.aws-study-flashcards-app.com');
    }
  });

  it('ignores letter case', () => {
    expect(cookieDomainFor('Cloud.LevelUpStudyHub.com')).toBe('.levelupstudyhub.com');
    expect(cookieDomainFor('CLOUD.AWS-STUDY-FLASHCARDS-APP.COM')).toBe('.aws-study-flashcards-app.com');
  });

  it('keeps a name ending in a dot host-only (the browser refuses the root domain there)', () => {
    expect(cookieDomainFor('levelupstudyhub.com.')).toBeNull();
    expect(cookieDomainFor('cloud.aws-study-flashcards-app.com.')).toBeNull();
  });

  it('gives no domain (a host-only cookie) to any other host', () => {
    for (const host of [
      'd111111abcdef8.cloudfront.net',
      'evil-levelupstudyhub.com', // not a subdomain, just a similar name
      'levelupstudyhub.com.evil.com',
      'notaws-study-flashcards-app.com',
      'localhost',
      '',
      undefined,
    ]) {
      expect(cookieDomainFor(host)).toBeNull();
    }
  });
});

// Links between the sites follow the page's name, because each name keeps its own sign-in.
describe('onThisName', () => {
  const NEW = 'cloud.levelupstudyhub.com';
  const OLD = 'cloud.aws-study-flashcards-app.com';

  it('moves a Study Hub link onto the new name when the page is on the new name', () => {
    expect(onThisName('https://aws-study-flashcards-app.com', NEW)).toBe('https://levelupstudyhub.com');
    expect(onThisName('https://architect.aws-study-flashcards-app.com', 'levelupstudyhub.com')).toBe('https://architect.levelupstudyhub.com');
    for (const sub of ['cloud', 'ai', 'architect', 'developer', 'bash', 'python', 'js', 'typescript', 'tutorials']) {
      expect(onThisName(`https://${sub}.aws-study-flashcards-app.com`, NEW)).toBe(`https://${sub}.levelupstudyhub.com`);
    }
  });

  it('sends every new-name-only course site to levelupstudyhub.com from a new-name page', () => {
    for (const sub of NEW_NAME_SUBDOMAINS) {
      expect(onThisName(`https://${sub}.aws-study-flashcards-app.com`, NEW)).toBe(`https://${sub}.levelupstudyhub.com`);
      expect(onThisName(`https://${sub}.levelupstudyhub.com`, NEW)).toBe(`https://${sub}.levelupstudyhub.com`);
    }
  });

  it('sends them to levelupstudyhub.com from an old-name page too (most have no old-name door)', () => {
    for (const sub of NEW_NAME_SUBDOMAINS) {
      expect(onThisName(`https://${sub}.aws-study-flashcards-app.com`, OLD)).toBe(`https://${sub}.levelupstudyhub.com`);
      expect(onThisName(`https://${sub}.aws-study-flashcards-app.com`, 'aws-study-flashcards-app.com')).toBe(`https://${sub}.levelupstudyhub.com`);
    }
  });

  it('sends them to levelupstudyhub.com on any other host (localhost, previews, no page address)', () => {
    for (const host of ['localhost', '127.0.0.1', 'd111111abcdef8.cloudfront.net', 'levelupstudyhub.com.', '', undefined]) {
      expect(onThisName('https://work.aws-study-flashcards-app.com', host)).toBe('https://work.levelupstudyhub.com');
      expect(onThisName('https://maps.levelupstudyhub.com', host)).toBe('https://maps.levelupstudyhub.com');
    }
    expect(onThisName('https://react.aws-study-flashcards-app.com')).toBe('https://react.levelupstudyhub.com');
  });

  it('keeps the path, query and fragment of a new-name-only site link', () => {
    expect(onThisName('https://ai-security.aws-study-flashcards-app.com/tutorial/prompt-injection?step=2&x=1#check', OLD))
      .toBe('https://ai-security.levelupstudyhub.com/tutorial/prompt-injection?step=2&x=1#check');
    expect(onThisName('https://Work-Data.AWS-Study-Flashcards-App.com/Path?Q=1#Top', 'localhost'))
      .toBe('https://work-data.levelupstudyhub.com/Path?Q=1#Top');
    expect(onThisName('https://spanish.aws-study-flashcards-app.com#vocab', NEW)).toBe('https://spanish.levelupstudyhub.com#vocab');
    expect(onThisName('https://portuguese.aws-study-flashcards-app.com/tutorial/start-here', OLD)).toBe('https://portuguese.levelupstudyhub.com/tutorial/start-here');
  });

  it('lists the seventeen new-name-only sites, none of them also a both-name site', () => {
    expect(NEW_NAME_SUBDOMAINS).toHaveLength(17);
    expect(new Set(NEW_NAME_SUBDOMAINS).size).toBe(17);
    for (const sub of NEW_NAME_SUBDOMAINS) expect(SITE_SUBDOMAINS).not.toContain(sub);
  });

  it('leaves look-alike addresses of the new-name-only sites alone', () => {
    for (const url of [
      'https://work.levelupstudyhub.com.evil.com/',
      'https://work.aws-study-flashcards-app.com.evil.com/',
      'https://work.evil-levelupstudyhub.com',
      'https://worknot.levelupstudyhub.com',
      'https://a.work.levelupstudyhub.com',
      'https://work.aws-study-flashcards-app.com@evil.com/',
      'https://work.aws-study-flashcards-app.com:8443/',
      'http://work.aws-study-flashcards-app.com',
    ]) {
      for (const host of [NEW, OLD, 'localhost']) expect(onThisName(url, host)).toBe(url);
    }
  });

  it('keeps the path, the part after "?" and the part after "#"', () => {
    expect(onThisName('https://aws-study-flashcards-app.com/terms.html', NEW)).toBe('https://levelupstudyhub.com/terms.html');
    expect(onThisName('https://cloud.aws-study-flashcards-app.com/?utm_source=readiness&x=1#plan', NEW))
      .toBe('https://cloud.levelupstudyhub.com/?utm_source=readiness&x=1#plan');
    expect(onThisName('https://aws-study-flashcards-app.com#pricing', NEW)).toBe('https://levelupstudyhub.com#pricing');
  });

  it('leaves every both-name site link exactly as written on the old name', () => {
    for (const url of [
      'https://aws-study-flashcards-app.com',
      'https://cloud.aws-study-flashcards-app.com',
      'https://aws-study-flashcards-app.com/privacy.html',
      'https://js.aws-study-flashcards-app.com/?a=b#c',
    ]) {
      expect(onThisName(url, OLD)).toBe(url);
      expect(onThisName(url, 'aws-study-flashcards-app.com')).toBe(url);
    }
  });

  it('leaves both-name site links alone on any other host (local copies, previews)', () => {
    for (const host of ['localhost', '127.0.0.1', 'd111111abcdef8.cloudfront.net', 'levelupstudyhub.com.', '', undefined]) {
      expect(onThisName('https://cloud.aws-study-flashcards-app.com', host)).toBe('https://cloud.aws-study-flashcards-app.com');
    }
  });

  it('never moves the sign-in address or a site that has no door under the new name', () => {
    for (const url of [
      'https://auth.aws-study-flashcards-app.com/oauth2/authorize',
      'https://sysops.aws-study-flashcards-app.com',
      'https://www.aws-study-flashcards-app.com',
      'https://javascript.aws-study-flashcards-app.com',
    ]) {
      expect(onThisName(url, NEW)).toBe(url);
    }
  });

  it('leaves look-alike and foreign addresses alone', () => {
    for (const url of [
      'https://aws-study-flashcards-app.com.evil.com/',
      'https://evil-aws-study-flashcards-app.com',
      'https://aws-study-flashcards-app.com@evil.com/',
      'https://aws-study-flashcards-app.com:8443/',
      'https://a.b.aws-study-flashcards-app.com',
      'http://aws-study-flashcards-app.com',
      'https://github.com',
      '/relative/path',
      '#tutorials',
    ]) {
      expect(onThisName(url, NEW)).toBe(url);
    }
    expect(onThisName(undefined, NEW)).toBeUndefined();
  });

  it('ignores letter case in the written link', () => {
    expect(onThisName('https://Cloud.AWS-Study-Flashcards-App.com/Path', NEW)).toBe('https://cloud.levelupstudyhub.com/Path');
  });

  it('reads the page address when no host is given', () => {
    // Tests run without a browser window (vitest's node environment), so there is no page address and links stay as written.
    expect(onThisName('https://cloud.aws-study-flashcards-app.com')).toBe('https://cloud.aws-study-flashcards-app.com');
  });
});

describe('isStudyHubAddress', () => {
  it('knows both names and their subdomains', () => {
    for (const url of ['https://levelupstudyhub.com/', 'https://cloud.levelupstudyhub.com/x', 'https://aws-study-flashcards-app.com/', 'https://js.aws-study-flashcards-app.com/']) {
      expect(isStudyHubAddress(url)).toBe(true);
    }
  });

  it('treats every other address as outside, including look-alikes and junk', () => {
    for (const url of ['https://www.google.com/search?q=aws-study-flashcards-app.com', 'https://levelupstudyhub.com.evil.com/', 'https://notaws-study-flashcards-app.com/', '', 'not a url', undefined]) {
      expect(isStudyHubAddress(url)).toBe(false);
    }
  });
});
