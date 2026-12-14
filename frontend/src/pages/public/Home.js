import React, { useCallback, useRef } from 'react';
import { LuArrowUpRight, LuBriefcase, LuBug, LuCheck, LuPlay, LuTerminal, LuUsers, LuX } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import cppIcon from '../../assets/images/cpp.png';
import javaIcon from '../../assets/images/java.png';
import jsIcon from '../../assets/images/javascript.png';
import kotlinIcon from '../../assets/images/kotlin.png';
import pythonIcon from '../../assets/images/python.png';
import PublicLayout from '../../components/layout/PublicLayout';
import { useAuth } from '../../context/AuthContext';
import useReveal from '../../hooks/useReveal';

const LANGS = [
  ['Python', pythonIcon, 'Clean syntax for automation, data science and AI.'],
  ['JavaScript', jsIcon, 'The language of every browser, and of Node.js servers.'],
  ['Java', javaIcon, 'Strongly typed and everywhere in large companies and Android.'],
  ['C++', cppIcon, 'Speed and control for games, systems and performance work.'],
  ['Kotlin', kotlinIcon, 'Modern, concise and null-safe: the Android favourite.'],
  ['PHP', null, 'The server side of the web, from WordPress to Laravel.'],
];
const STEPS = [
  ['Tell us where you are', 'A short placement quiz finds your level in the language you choose, and your chapters are tuned to it.'],
  ['Practise with nine kinds of exercise', 'Complete the code, predict the output, spot the bug, explain it, write it. Your code runs against real tests.'],
  ['Get feedback you can act on', 'Failed tests, style notes and an AI review tell you what went wrong and why, with hints before answers.'],
  ['Watch the gaps close', 'Streaks, XP and a progress report show your weak chapters, and daily challenges target them.'],
];
const TOOLS = [
  [LuTerminal, 'Playground', 'Run code in six languages and save your snippets.', '/playground'],
  [LuBug, 'Debugger', 'Paste broken code and get the error explained and fixed.', '/debugger'],
  [LuUsers, 'Pair programming', 'Code with a friend in real time, with chat.', '/pair'],
  [LuBriefcase, 'Interview prep', 'Timed problems with hidden test cases.', '/interview'],
];
const PROOF = [
  'Nine exercise types, from quizzes to full programs',
  'Your code runs against real tests, with instant feedback',
  'Every failed test explained in plain English',
];
const MARQUEE = [
  'Python', 'JavaScript', 'Java', 'C++', 'Kotlin', 'PHP',
  'Real tests', 'AI feedback', '9 exercise types', 'Debugging', 'Pair programming', 'Interview prep', 'Daily challenges',
];

function HeroConsole() {
  return (
    <figure className="hero-console" aria-label="Example of CodeMaster feedback on a Python exercise">
      <div className="console-bar">
        <span className="console-dots" aria-hidden="true"><span /><span /><span /></span>
        <span className="console-file">sum_to_n.py</span>
        <span className="badge badge-accent">Python</span>
      </div>
      <div className="console-code">
        <span className="scanline" aria-hidden="true" />
        <div className="hero-line" style={{ '--i': 0 }}><span className="hero-ln">1</span><code>def sum_to_n(n):</code></div>
        <div className="hero-line" style={{ '--i': 1 }}><span className="hero-ln">2</span><code>    total = 0</code></div>
        <div className="hero-line hero-line-bad" style={{ '--i': 2 }}><span className="hero-ln">3</span><code>    for i in range(1, n):</code><span className="hero-mark">stops before n</span></div>
        <div className="hero-line" style={{ '--i': 3 }}><span className="hero-ln">4</span><code>        total += i</code></div>
        <div className="hero-line" style={{ '--i': 4 }}><span className="hero-ln">5</span><code>    return total</code><span className="hero-caret" aria-hidden="true" /></div>
      </div>
      <figcaption className="console-feedback">
        <div className="console-status">
          <span className="test-icon run"><LuPlay aria-hidden="true" /></span>
          Ran 2 tests
          <span className="console-time">38 ms</span>
        </div>
        <div className="test test-ok"><LuCheck aria-hidden="true" />n = 1 returns 0 <span className="muted">(expected 0)</span></div>
        <div className="test test-bad"><LuX aria-hidden="true" />n = 5 returns 10 <span className="muted">(expected 15)</span></div>
        <div className="hero-card-note"><b className="note-label">Why it fails.</b> <code>range(1, n)</code> stops before <code>n</code>. Use <code>range(1, n + 1)</code> so the last number is included.</div>
      </figcaption>
    </figure>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  const heroRef = useRef(null);
  useReveal();

  const handleMove = useCallback((e) => {
    const el = heroRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    el.style.setProperty('--my', `${e.clientY - rect.top}px`);
  }, []);

  return (
    <PublicLayout title="Learn to code">
      <div className="landing">
        <div className="aura" aria-hidden="true">
          <span className="aura-blob aura-1" />
          <span className="aura-blob aura-2" />
          <span className="aura-blob aura-3" />
          <span className="aura-grid" />
        </div>

        <section className="hero" ref={heroRef} onMouseMove={handleMove}>
          <div className="hero-copy">
            <p className="hero-kicker"><span className="kicker-dot" aria-hidden="true" />AI-guided practice in six languages</p>
            <h1>Learn to code with <span className="hero-mark-wrap">feedback<svg className="hero-scribble" viewBox="0 0 230 16" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="scribble-grad" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="#6fd0ff" /><stop offset="55%" stopColor="#b75cff" /><stop offset="100%" stopColor="#ff9ad5" /></linearGradient></defs><path d="M3 11.5C42 4.5 94 3 136 6.5c32 2.7 62 2.3 90-2.5" /></svg></span> that reads your code.</h1>
            <p className="hero-lead">CodeMaster adapts lessons and exercises to your level, runs your solutions against real tests, and explains every mistake in plain English.</p>
            <div className="hero-actions">
              <Link to={isAuthenticated ? '/dashboard' : '/signup'} className="btn btn-lg">{isAuthenticated ? 'Go to your dashboard' : 'Start learning free'}</Link>
              <Link to="/about-us" className="btn btn-secondary btn-lg">How it works</Link>
            </div>
            <ul className="hero-proof" role="list">
              {PROOF.map((line) => <li key={line}><LuCheck aria-hidden="true" />{line}</li>)}
            </ul>
          </div>
          <div className="hero-stage">
            <span className="hero-ring" aria-hidden="true" />
            <span className="hero-chip hero-chip-1"><LuCheck aria-hidden="true" />2 of 2 tests passed</span>
            <span className="hero-chip hero-chip-2">+40 XP</span>
            <HeroConsole />
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[0, 1].map((dup) => (
              <div className="marquee-group" key={dup}>
                {MARQUEE.map((item) => <span className="marquee-item" key={item}>{item}</span>)}
              </div>
            ))}
          </div>
        </div>

        <section className="section">
          <div className="section-inner">
            <div className="section-head" data-reveal>
              <h2>Six languages, one way of learning</h2>
              <p className="muted section-lead">Every course has nine chapters, from your first program to exceptions, and the same nine exercise types in each.</p>
            </div>
            <ul className="lang-grid" role="list">
              {LANGS.map(([name, icon, text], i) => (
                <li key={name} className="lang-item" data-reveal style={{ '--d': `${i * 0.06}s` }}>
                  {icon ? <img src={icon} alt="" width="40" height="40" /> : <span className="lang-fallback" aria-hidden="true">P</span>}
                  <div><h3>{name}</h3><p className="muted">{text}</p></div>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section">
          <div className="section-inner split-section">
            <div data-reveal>
              <h2>A course that adapts to you</h2>
              <p className="muted section-lead">Your programming level, your English level and your results all shape what you see next.</p>
            </div>
            <ol className="steps" role="list">
              {STEPS.map(([t, d], i) => <li key={t} data-reveal style={{ '--d': `${i * 0.08}s` }}><span className="step-n" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p className="muted">{d}</p></div></li>)}
            </ol>
          </div>
        </section>

        <section className="section">
          <div className="section-inner">
            <div className="section-head" data-reveal>
              <h2>Tools for the hours between lessons</h2>
              <p className="muted section-lead">Run an idea, chase down a bug, or solve a timed problem. All four work in the same six languages.</p>
            </div>
            <div className="tool-rail">
              {TOOLS.map(([Icon, t, d, to], i) => (
                <Link key={t} to={to} className="tool-row" data-reveal style={{ '--d': `${i * 0.07}s` }}>
                  <span className="tool-row-icon"><Icon aria-hidden="true" /></span>
                  <div><h3>{t}</h3><p>{d}</p></div>
                  <LuArrowUpRight className="link-arrow" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="section cta-band">
          <div className="section-inner">
            <div className="cta-panel" data-reveal>
              <div>
                <h2>Write your first program today.</h2>
                <p>Two minutes to sign up, ten to finish your placement quiz. Your first chapter is waiting.</p>
              </div>
              <div className="cta-actions">
                <Link to={isAuthenticated ? '/courses' : '/signup'} className="btn btn-lg">{isAuthenticated ? 'Browse courses' : 'Create your account'}</Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
