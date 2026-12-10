ARTICLES = [
    dict(slug="how-to-read-error-messages", title="How to Read Error Messages", tags=["debugging", "beginner"], course=None, summary="Error messages are clues, not insults. Learn the 3-step routine that makes them useful.",
         body="""# How to Read Error Messages

Every beginner meets a wall of red text. The trick is to read it in the right order.

## 1. Read the last line first
In most languages the **last line** names the problem: `NameError`, `TypeError`, `cannot find symbol`, `expected ';'`. That is the *what*.

## 2. Find the line number
Messages include a file name and a line number such as `main.py:7`. That is the *where*. If the line looks fine, check the line **above** it: a missing bracket or quote is often reported on the next line.

## 3. Read the lines in between
A *stack trace* lists the calls that led to the problem, from oldest to newest. The last entry in your own code is usually the one to fix.

## Common messages
| Message | Usually means |
|---|---|
| `NameError` / `is not defined` | typo, or the variable was never created |
| `TypeError` | wrong type, e.g. adding text to a number |
| `IndexError` | you asked for a position that does not exist |
| `SyntaxError` | a missing quote, bracket or colon |

## Habit
Change **one thing**, run again, read the new message. Use the **Debugger** page to get a plain-language explanation of any error."""),
    dict(slug="big-o-in-plain-english", title="Big-O in Plain English", tags=["algorithms", "interview"], course=None, summary="How to talk about the speed of algorithms without any scary maths.",
         body="""# Big-O in Plain English

Big-O describes how the work grows as the input grows, ignoring small details.

| Notation | Name | Example |
|---|---|---|
| O(1) | constant | reading `list[3]` |
| O(log n) | logarithmic | binary search |
| O(n) | linear | looping once through a list |
| O(n log n) | linearithmic | good sorting algorithms |
| O(n²) | quadratic | a loop inside a loop |

## Feel the difference
With 1,000 items an O(n²) algorithm does about **1,000,000** steps; an O(n) one does **1,000**. With a million items the gap becomes impossible to ignore.

## Rules of thumb
- One loop over the data → O(n).
- Nested loops over the same data → O(n²).
- Halving the problem each step → O(log n).
- Dictionary / hash-set lookups are ~O(1) and often replace an inner loop.

## In interviews
State the complexity of your solution out loud, then ask whether a faster approach exists. Use the **Optimizer** page to spot hidden inefficiencies."""),
    dict(slug="interview-prep-roadmap", title="A 4-Week Interview Prep Roadmap", tags=["interview", "career"], course=None, summary="A realistic plan that balances fundamentals, practice and communication.",
         body="""# A 4-Week Interview Prep Roadmap

## Week 1 — Fundamentals
Arrays, strings, hash maps. Solve two easy problems a day and explain each one aloud.

## Week 2 — Core patterns
Two pointers, sliding window, stacks, binary search. Learn to *recognise* the pattern before coding.

## Week 3 — Harder structures
Recursion, trees, dynamic programming basics, sorting-based tricks.

## Week 4 — Simulate
Take **timed tests** on the Interview page: 2 problems in 30 minutes. Review every failed test.

## During the interview
1. Repeat the problem and ask about edge cases.
2. Describe a brute-force idea first.
3. Improve it and state the complexity.
4. Code cleanly, then test with an example by hand."""),
    dict(slug="intro-to-rest-apis", title="Introduction to REST APIs", tags=["web", "api"], course=None, summary="What an API is, what GET and POST mean and how to read a JSON response.",
         body="""# Introduction to REST APIs

An **API** lets programs talk to each other. A **REST API** does it over HTTP, the same protocol as the web.

## Requests
- **GET** read data
- **POST** create data
- **PUT / PATCH** update data
- **DELETE** remove data

A request has a URL, a method, optional *headers* (metadata) and an optional *body*.

## Responses
The server answers with a **status code** and usually JSON:

```json
{ "id": 1, "title": "Hello" }
```

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 400 | Your request was invalid |
| 401 / 403 | Not logged in / not allowed |
| 404 | Not found |
| 500 | Server bug |

## Try it
Open the **API Tools** page, pick a preset such as *JSONPlaceholder – list posts*, press Send and inspect the status, headers and body."""),
    dict(slug="choosing-your-first-language", title="Choosing Your First Programming Language", tags=["beginner", "career"], course=None, summary="Python, JavaScript, Java, C++, Kotlin or PHP? A practical guide.",
         body="""# Choosing Your First Programming Language

There is no wrong answer — concepts transfer. Pick by goal:

- **Python** — readable syntax; automation, data, AI. Best default for absolute beginners.
- **JavaScript** — runs in every browser; essential for web front-ends.
- **Java** — strict and structured; large companies and Android heritage.
- **C++** — maximum control and speed; games and systems.
- **Kotlin** — modern, concise; the preferred language for Android.
- **PHP** — powers a huge part of the web (WordPress, Laravel).

## Advice
Learn **one** language well first. Once you understand variables, loops, functions and classes, the second language takes a fraction of the time."""),
    dict(slug="debugging-strategies", title="Five Debugging Strategies That Work", tags=["debugging"], course=None, summary="Stop guessing. Use a systematic approach to find bugs faster.",
         body="""# Five Debugging Strategies That Work

1. **Reproduce it.** Find the smallest input that triggers the bug.
2. **Print and inspect.** Show the value of variables just before the failure.
3. **Bisect.** Comment out half the code; is the bug still there? Keep halving.
4. **Rubber-duck it.** Explain the code line by line to an imaginary duck — or to the AI Tutor.
5. **Question your assumptions.** The bug is rarely where you are sure it can't be.

## Types of errors
- **Syntax** — the program will not start.
- **Runtime** — it crashes while running.
- **Logic** — it runs but gives the wrong answer (the hardest kind)."""),
    dict(slug="clean-code-habits", title="Clean Code Habits for Beginners", tags=["best practices"], course=None, summary="Small habits that make your code easier to read, test and fix.",
         body="""# Clean Code Habits for Beginners

- **Name things clearly.** `total_price` beats `tp`.
- **One function, one job.** If you need "and" to describe it, split it.
- **Avoid magic numbers.** Put `0.19` in a named constant such as `TAX_RATE`.
- **Don't repeat yourself.** Copy-pasted code is a future bug in two places.
- **Comment the why, not the what.**
- **Handle errors explicitly.** Never silence an exception with an empty `catch`.
- **Keep it formatted.** Consistent indentation is part of readability.

Paste code into the **Optimizer** page to get a checklist like this applied to *your* code."""),
    dict(slug="git-basics", title="Git Basics in 10 Minutes", tags=["tools"], course=None, summary="Track changes, undo mistakes and collaborate with the six commands you need.",
         body="""# Git Basics in 10 Minutes

```bash
git init                      # start tracking a folder
git status                    # what changed?
git add file.py               # stage a change
git commit -m "Add feature"   # save a snapshot
git log --oneline             # history
git switch -c my-feature      # new branch
```

## Remote repositories
```bash
git remote add origin <url>
git push -u origin main
git pull
```

## Good commit messages
Write in the imperative: *"Fix login redirect"*, not *"fixed stuff"*. Commit small and often."""),
    dict(slug="sql-in-ten-minutes", title="SQL in Ten Minutes", tags=["databases", "sql"], course=None, summary="SELECT, WHERE, JOIN and GROUP BY — enough SQL to be dangerous.",
         body="""# SQL in Ten Minutes

```sql
SELECT name, age FROM students WHERE age > 20 ORDER BY age DESC;
```

## Joining tables
```sql
SELECT s.name, c.title, e.score
FROM enrollments e
JOIN students s ON s.id = e.student_id
JOIN courses  c ON c.id = e.course_id;
```

## Aggregation
```sql
SELECT c.title, AVG(e.score) AS average
FROM enrollments e JOIN courses c ON c.id = e.course_id
GROUP BY c.title;
```

Practise on the **API Tools → SQL** tab using the built-in *students* dataset."""),
    dict(slug="using-ai-tutors-well", title="Using an AI Tutor Without Cheating Yourself", tags=["learning"], course=None, summary="How to get faster without outsourcing your thinking.",
         body="""# Using an AI Tutor Without Cheating Yourself

AI can explain anything — which makes it easy to skip the struggle that creates learning.

## Do
- Try for 10 minutes **before** asking.
- Ask for a **hint**, not the answer.
- Ask *why*, then re-write the solution from memory.
- Verify by running the code.

## Don't
- Paste a task and copy the answer.
- Accept an explanation you can't repeat in your own words.

AI can be wrong. Treat it like a smart classmate: useful, but check its work."""),
]
