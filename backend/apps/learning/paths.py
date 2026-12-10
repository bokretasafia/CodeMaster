"""Learning-path templates (roadmap by goal). Steps reference courses/chapters/tools/articles."""

def ch(title, desc, course, a, b):
    return {"title": title, "description": desc, "kind": "chapters", "course": course, "from": a, "to": b}


def tool(title, desc, path, uses):
    return {"title": title, "description": desc, "kind": "tool", "path": path, "uses": uses}


def art(title, desc, slug):
    return {"title": title, "description": desc, "kind": "article", "slug": slug}


PATHS = {
    "beginner_to_advanced": [
        ch("Python foundations", "Programs, variables, data types and operators.", "python", 1, 3),
        ch("Control flow & functions", "Make decisions, repeat work and package logic.", "python", 4, 6),
        ch("Data structures & OOP", "Collections, classes and error handling.", "python", 7, 9),
        tool("Practise freely", "Experiment in the playground and save snippets.", "/playground", "snippets"),
        ch("A second language: JavaScript", "See the same ideas in the language of the web.", "javascript", 1, 9),
        tool("Write cleaner code", "Get efficiency and style feedback on your solutions.", "/optimizer", "optimizer"),
        tool("Test yourself", "Timed coding tests to check you're job-ready.", "/interview", "interview"),
    ],
    "web_development": [
        ch("JavaScript basics", "Variables, operators and conditions.", "javascript", 1, 4),
        ch("JavaScript logic", "Loops, functions and collections.", "javascript", 5, 7),
        ch("JavaScript objects & errors", "Classes and error handling.", "javascript", 8, 9),
        art("Understand REST APIs", "How browsers and servers talk.", "intro-to-rest-apis"),
        tool("Call real APIs", "Send HTTP requests and inspect responses.", "/api-tools", "http"),
        ch("Server side with PHP", "Programming fundamentals on the server.", "php", 1, 5),
        tool("Debug like a pro", "Paste broken code and learn why it fails.", "/debugger", "debugger"),
    ],
    "data_science": [
        ch("Python foundations", "Programs, variables, data types and operators.", "python", 1, 3),
        ch("Control flow & functions", "Decisions, loops and reusable functions.", "python", 4, 6),
        ch("Collections & OOP", "Lists, dictionaries and classes.", "python", 7, 9),
        tool("Query data with SQL", "Practise SQL in the built-in database playground.", "/api-tools", "sql"),
        art("Big-O in plain English", "Reason about the speed of algorithms.", "big-o-in-plain-english"),
        tool("Daily practice", "Personalised challenges for your weak spots.", "/challenges", "challenges"),
    ],
    "interview_prep": [
        ch("Python crash course (basics)", "Syntax, variables and control flow.", "python", 1, 5),
        ch("Python crash course (advanced)", "Functions, collections, OOP and errors.", "python", 6, 9),
        art("Interview roadmap", "How to prepare in 4 weeks.", "interview-prep-roadmap"),
        art("Big-O in plain English", "Complexity analysis you can explain aloud.", "big-o-in-plain-english"),
        tool("Timed coding tests", "Simulate a real technical interview.", "/interview", "interview"),
        tool("Optimise your solutions", "Improve complexity and readability.", "/optimizer", "optimizer"),
    ],
    "mobile_apps": [
        ch("Kotlin basics", "Syntax, variables and operators.", "kotlin", 1, 3),
        ch("Kotlin control & functions", "Conditions, loops, functions.", "kotlin", 4, 6),
        ch("Kotlin collections & classes", "Collections, OOP, errors.", "kotlin", 7, 9),
        ch("Java for Android context", "Understand the Java ecosystem behind Android.", "java", 1, 9),
        tool("Debug like a pro", "Paste broken code and learn why it fails.", "/debugger", "debugger"),
    ],
    "systems": [
        ch("C++ foundations", "Compilation, types and operators.", "cpp", 1, 4),
        ch("C++ logic", "Loops, functions and collections.", "cpp", 5, 7),
        ch("C++ OOP & errors", "Classes, exceptions and debugging.", "cpp", 8, 9),
        art("Big-O in plain English", "Performance starts with complexity.", "big-o-in-plain-english"),
        tool("Optimise your solutions", "Spot inefficiencies automatically.", "/optimizer", "optimizer"),
    ],
}
