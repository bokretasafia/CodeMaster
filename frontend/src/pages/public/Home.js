import React from 'react';
import { LuBriefcase, LuBug, LuCheck, LuTerminal, LuUsers, LuX } from 'react-icons/lu';
import { Link } from 'react-router-dom';
import cppIcon from '../../assets/images/cpp.png';
import javaIcon from '../../assets/images/java.png';
import jsIcon from '../../assets/images/javascript.png';
import kotlinIcon from '../../assets/images/kotlin.png';
import pythonIcon from '../../assets/images/python.png';
import PublicLayout from '../../components/layout/PublicLayout';
import { useAuth } from '../../context/AuthContext';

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
  [LuTerminal, 'Playground', 'Run code in six languages and save your snippets.'],
  [LuBug, 'Debugger', 'Paste broken code and get the error explained and fixed.'],
  [LuUsers, 'Pair programming', 'Code with a friend in real time, with chat.'],
  [LuBriefcase, 'Interview prep', 'Timed problems with hidden test cases.'],
];
const QUOTES = [
  ['Brandon Vega', 'As a new computer science student, I struggled to grasp the concepts of programming until I discovered Code Master.'],
  ['Chris Wei', 'The instant feedback on my code significantly boosted my confidence and skills.'],
  ['Karen Weiss', 'Code Master transformed how I learn programming.'],
];

function HeroCard() {
  return (
    <figure className="hero-card" aria-label="Example of CodeMaster feedback on a Python exercise">
      <div className="hero-card-bar"><span>sum_to_n.py</span><span className="badge badge-accent">Python</span></div>
      <pre className="hero-code" aria-hidden="true">
        <code><span className="token keyword">def</span> <span className="token function">sum_to_n</span>(n):{'\n'}{'    '}total = <span className="token number">0</span>{'\n'}{'    '}<span className="token keyword">for</span> i <span className="token keyword">in</span> <span className="token builtin">range</span>(<span className="token number">1</span>, n):{'\n'}{'        '}total += i{'\n'}{'    '}<span className="token keyword">return</span> total</code>
      </pre>
      <div className="hero-card-tests">
        <div className="test test-ok"><LuCheck aria-hidden="true" />n = 1 returns 0 <span className="muted">(expected 0)</span></div>
        <div className="test test-bad"><LuX aria-hidden="true" />n = 5 returns 10 <span className="muted">(expected 15)</span></div>
      </div>
      <figcaption className="hero-card-note"><b>Why it fails.</b> <code>range(1, n)</code> stops before <code>n</code>. Use <code>range(1, n + 1)</code> so the last number is included.</figcaption>
    </figure>
  );
}

export default function Home() {
  const { isAuthenticated } = useAuth();
  return (
    <PublicLayout title="Learn to code">
      <section className="hero">
        <div className="hero-copy">
          <h1>Learn to code with feedback that reads your code.</h1>
          <p className="hero-lead">CodeMaster adapts lessons and exercises to your level, runs your solutions against real tests, and explains every mistake in plain English.</p>
          <div className="cluster">
            <Link to={isAuthenticated ? '/dashboard' : '/signup'} className="btn btn-lg">{isAuthenticated ? 'Go to your dashboard' : 'Start learning free'}</Link>
            <Link to="/about-us" className="btn btn-secondary btn-lg">How it works</Link>
          </div>
        </div>
        <HeroCard />
      </section>

      <section className="section">
        <div className="section-inner">
          <h2>Six languages, one way of learning</h2>
          <p className="muted section-lead">Every course has nine chapters, from your first program to exceptions, and the same nine exercise types in each.</p>
          <ul className="lang-grid" role="list">
            {LANGS.map(([name, icon, text]) => (
              <li key={name} className="lang-item">
                {icon ? <img src={icon} alt="" width="40" height="40" /> : <span className="lang-fallback" aria-hidden="true">P</span>}
                <div><h3>{name}</h3><p className="muted">{text}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section-alt">
        <div className="section-inner split-section">
          <div>
            <h2>A course that adapts to you</h2>
            <p className="muted section-lead">Your programming level, your English level and your results all shape what you see next.</p>
          </div>
          <ol className="steps" role="list">
            {STEPS.map(([t, d], i) => <li key={t}><span className="step-n" aria-hidden="true">{i + 1}</span><div><h3>{t}</h3><p className="muted">{d}</p></div></li>)}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="section-inner">
          <h2>Tools for the hours between lessons</h2>
          <div className="grid-auto mt-5" style={{ '--min': '14rem' }}>
            {TOOLS.map(([Icon, t, d]) => <div key={t} className="tool-row"><Icon aria-hidden="true" /><div><h3>{t}</h3><p className="muted">{d}</p></div></div>)}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="section-inner">
          <h2>What students say</h2>
          <div className="grid-auto mt-5" style={{ '--min': '18rem' }}>
            {QUOTES.map(([name, q]) => (
              <figure key={name} className="quote">
                <blockquote><p>{q}</p></blockquote>
                <figcaption><span className="initials" aria-hidden="true">{name.split(' ').map((w) => w[0]).join('')}</span><span><b>{name}</b><br /><span className="faint">Computer science student</span></span></figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section cta-band">
        <div className="section-inner center">
          <h2>Write your first program today.</h2>
          <p className="muted section-lead" style={{ marginInline: 'auto' }}>It takes two minutes to sign up and ten to finish your placement quiz.</p>
          <Link to={isAuthenticated ? '/courses' : '/signup'} className="btn btn-lg mt-5">{isAuthenticated ? 'Browse courses' : 'Create your account'}</Link>
        </div>
      </section>
    </PublicLayout>
  );
}
