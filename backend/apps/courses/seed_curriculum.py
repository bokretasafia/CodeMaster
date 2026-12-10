"""Static curriculum used (a) to seed courses/chapters and (b) as the OFFLINE FALLBACK for every generator
when the Gemini API is unavailable. 9 concepts x 6 languages."""

COURSES = [
    dict(slug="python", name="Python", runner="python", color="#3776AB", order=1, hours=14,
         description="Python is readable, versatile and the first choice for automation, data science and AI. "
                     "Learn the fundamentals with hands-on exercises and instant AI feedback."),
    dict(slug="javascript", name="JavaScript", runner="javascript", color="#F7DF1E", order=2, hours=14,
         description="The language of the web. From variables to classes, build the foundation for front-end and Node.js development."),
    dict(slug="java", name="Java", runner="java", color="#E76F00", order=3, hours=16,
         description="Enterprise-grade reliability and strong typing. Learn object-oriented programming the Java way."),
    dict(slug="cpp", name="C++", runner="cpp", color="#00599C", order=4, hours=18,
         description="Raw power and precision for games, systems and high-performance software."),
    dict(slug="kotlin", name="Kotlin", runner="kotlin", color="#7F52FF", order=5, hours=12,
         description="Modern, concise and null-safe: the preferred language for Android and a great JVM language."),
    dict(slug="php", name="PHP", runner="php", color="#777BB4", order=6, hours=12,
         description="Power the server side of the web. Learn the basics that drive WordPress, Laravel and countless sites."),
]

CURRICULUM = [
    dict(title="Introduction to Programming",
         summary="What a program is, how code is executed and how to print your first message.",
         topics=["Programs and instructions", "Compilers vs interpreters", "Output statements", "Comments", "Syntax"],
         glossary=[("Program", "an ordered list of instructions that a computer carries out"),
                   ("Syntax", "the set of rules that define how code must be written in a language"),
                   ("Comment", "text in the code that is ignored by the computer and written for humans"),
                   ("Output statement", "an instruction that displays a value to the user"),
                   ("Interpreter", "a tool that reads and executes code line by line without a separate build step")],
         task=dict(title="Greet someone", description="Read a name (one line) and print `Hello, <name>!` — for the input `Ada` print `Hello, Ada!`.",
                   tests=[dict(input="Ada", expected="Hello, Ada!"), dict(input="World", expected="Hello, World!"), dict(input="CodeMaster", expected="Hello, CodeMaster!", hidden=True)],
                   hints=["Read one line of input.", "Join the greeting, the name and the exclamation mark into one line of output."])),
    dict(title="Variables and Data Types",
         summary="Store values in named variables and understand integers, text and booleans.",
         topics=["Declaring variables", "Integers and decimals", "Strings", "Booleans", "Type conversion"],
         glossary=[("Variable", "a named place in memory that stores a value which can change"),
                   ("Data type", "the kind of value a piece of data is, such as number, text or true/false"),
                   ("String", "a sequence of characters used to represent text"),
                   ("Boolean", "a value that is either true or false"),
                   ("Integer", "a whole number without a decimal part")],
         task=dict(title="Add two numbers", description="Read two integers `a` and `b` (one per line) and print their sum.",
                   tests=[dict(input="3\n4", expected="7"), dict(input="-5\n10", expected="5"), dict(input="100\n250", expected="350", hidden=True)],
                   hints=["Input arrives as text: convert it to a number.", "Add the two numbers and print the result."])),
    dict(title="Operators and Expressions",
         summary="Combine values with arithmetic, comparison and logical operators.",
         topics=["Arithmetic operators", "Modulo", "Comparison operators", "Logical operators", "Operator precedence"],
         glossary=[("Operator", "a symbol that performs an operation on one or more values"),
                   ("Modulo", "the operator that returns the remainder of a division"),
                   ("Expression", "a combination of values and operators that evaluates to a single value"),
                   ("Comparison operator", "an operator that compares two values and yields true or false"),
                   ("Operator precedence", "the rules that decide which operation is evaluated first")],
         task=dict(title="Remainder", description="Read integers `a` and `b` (one per line, `b` > 0) and print the remainder of `a` divided by `b`.",
                   tests=[dict(input="17\n5", expected="2"), dict(input="20\n4", expected="0"), dict(input="9\n10", expected="9", hidden=True)],
                   hints=["Which operator gives the remainder?"])),
    dict(title="Conditional Statements",
         summary="Make decisions in code with if, else and else-if.",
         topics=["if / else", "else-if chains", "Boolean conditions", "Nested conditions", "Truthiness"],
         glossary=[("Condition", "an expression that is evaluated as true or false to control the flow of a program"),
                   ("If statement", "a statement that runs a block of code only when its condition is true"),
                   ("Else branch", "the block that runs when the if condition is false"),
                   ("Control flow", "the order in which a program's statements are executed"),
                   ("Nested condition", "a condition placed inside another condition")],
         task=dict(title="Even or odd", description="Read an integer `n` (n >= 0) and print `even` if it is even, otherwise `odd`.",
                   tests=[dict(input="4", expected="even"), dict(input="7", expected="odd"), dict(input="0", expected="even", hidden=True), dict(input="15", expected="odd", hidden=True)],
                   hints=["n % 2 tells you the parity."])),
    dict(title="Loops",
         summary="Repeat work with for and while loops.",
         topics=["for loops", "while loops", "Counters and accumulators", "break and continue", "Off-by-one errors"],
         glossary=[("Loop", "a structure that repeats a block of code while a condition holds or for each item"),
                   ("Iteration", "one single pass through the body of a loop"),
                   ("Accumulator", "a variable that collects a running total inside a loop"),
                   ("Infinite loop", "a loop whose condition never becomes false so it never ends"),
                   ("Break statement", "a statement that exits the loop immediately")],
         task=dict(title="Sum to N", description="Read a positive integer `n` and print the sum of all integers from 1 to `n`.",
                   tests=[dict(input="5", expected="15"), dict(input="1", expected="1"), dict(input="10", expected="55", hidden=True), dict(input="100", expected="5050", hidden=True)],
                   hints=["Start a total at 0 and add every number in the loop."])),
    dict(title="Functions",
         summary="Package reusable logic into functions with parameters and return values.",
         topics=["Defining functions", "Parameters and arguments", "Return values", "Scope", "Recursion"],
         glossary=[("Function", "a named, reusable block of code that performs a task"),
                   ("Parameter", "a variable listed in a function definition that receives a value"),
                   ("Argument", "the actual value passed to a function when it is called"),
                   ("Return value", "the result a function hands back to the code that called it"),
                   ("Scope", "the part of a program where a variable can be accessed")],
         task=dict(title="Factorial function", description="Write a function that computes n! and use it: read `n` (0 <= n <= 12) and print n factorial.",
                   tests=[dict(input="5", expected="120"), dict(input="0", expected="1"), dict(input="1", expected="1", hidden=True), dict(input="10", expected="3628800", hidden=True)],
                   hints=["0! is 1.", "Multiply 1*2*...*n in a loop, or use recursion."])),
    dict(title="Arrays, Lists and Maps",
         summary="Work with collections of values: indexing, iterating and key-value data.",
         topics=["Lists / arrays", "Indexing", "Iterating collections", "Maps / dictionaries", "Common operations"],
         glossary=[("Array", "an ordered collection of elements accessed by position"),
                   ("Index", "the position number of an element inside a collection, usually starting at 0"),
                   ("Map", "a collection that stores values under unique keys"),
                   ("Element", "a single item stored inside a collection"),
                   ("Length", "the number of elements a collection currently holds")],
         task=dict(title="Largest number", description="The first line has `n`, the second line has `n` space-separated integers. Print the largest.",
                   tests=[dict(input="5\n3 9 2 7 4", expected="9"), dict(input="3\n-5 -2 -9", expected="-2"), dict(input="1\n42", expected="42", hidden=True)],
                   hints=["Keep track of the best value seen so far.", "Don't initialise the maximum to 0: numbers can be negative."])),
    dict(title="Object-Oriented Programming",
         summary="Model real things with classes, objects, attributes and methods.",
         topics=["Classes and objects", "Attributes", "Methods", "Constructors", "Encapsulation"],
         glossary=[("Class", "a blueprint that defines the attributes and behaviour of a kind of object"),
                   ("Object", "an instance of a class holding its own data"),
                   ("Method", "a function that belongs to a class and works on its objects"),
                   ("Constructor", "a special method that runs when an object is created to set it up"),
                   ("Encapsulation", "bundling data with the methods that use it and restricting direct access")],
         task=dict(title="Rectangle class", description="Create a `Rectangle` class with width, height and an `area()` method. Read width and height (one per line) and print the area.",
                   tests=[dict(input="3\n4", expected="12"), dict(input="10\n10", expected="100"), dict(input="7\n1", expected="7", hidden=True)],
                   hints=["Store both values in the constructor.", "area() multiplies them."])),
    dict(title="Error Handling",
         summary="Handle failures gracefully with exceptions and learn to debug.",
         topics=["Exceptions", "try / catch", "finally", "Syntax vs runtime vs logic errors", "Debugging strategies"],
         glossary=[("Exception", "an event that signals something went wrong while a program is running"),
                   ("Try-catch block", "a structure that runs risky code and handles any exception it throws"),
                   ("Syntax error", "a mistake in the structure of the code that stops it from being understood"),
                   ("Logic error", "a mistake that lets the program run but produce a wrong result"),
                   ("Debugging", "the process of finding and fixing errors in a program")],
         task=dict(title="Safe sum", description="One line of space-separated tokens. Add up the tokens that are valid integers and ignore the rest (use exception handling). Print the sum.",
                   tests=[dict(input="1 2 x 4", expected="7"), dict(input="a b", expected="0"), dict(input="10 20 30", expected="60", hidden=True)],
                   hints=["Try converting each token and catch the failure."])),
]

STARTERS = {
    "python": "# Write your solution here\n",
    "javascript": "const lines = require('fs').readFileSync(0, 'utf8').split('\\n');\n// Write your solution here\n",
    "java": "import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}\n",
    "cpp": "#include <iostream>\n#include <string>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    return 0;\n}\n",
    "kotlin": "fun main() {\n    val lines = generateSequence(::readLine).toList()\n    // Write your solution here\n}\n",
    "php": "<?php\n$lines = file('php://stdin', FILE_IGNORE_NEW_LINES);\n// Write your solution here\n",
}

# (code, expected output, token to blank out for 'Complete the code')
S = {}
S["python"] = [
    (r'''# My first program
print("Hello, CodeMaster!")''', "Hello, CodeMaster!", "print"),
    (r'''name = "Ada"
age = 36
print(name, "is", age)''', "Ada is 36", "age"),
    (r'''a = 17
b = 5
print(a + b)
print(a % b)''', "22\n2", "%"),
    (r'''n = 7
if n % 2 == 0:
    print("even")
else:
    print("odd")''', "odd", "else"),
    (r'''total = 0
for i in range(1, 5):
    total += i
print(total)''', "10", "range"),
    (r'''def square(x):
    return x * x

print(square(6))''', "36", "return"),
    (r'''fruits = ["apple", "banana", "cherry"]
fruits.append("date")
print(len(fruits))
print(fruits[1])''', "4\nbanana", "append"),
    (r'''class Dog:
    def __init__(self, name):
        self.name = name

    def speak(self):
        return self.name + " says woof"

print(Dog("Rex").speak())''', "Rex says woof", "__init__"),
    (r'''try:
    value = int("abc")
except ValueError:
    print("Not a number")
finally:
    print("Done")''', "Not a number\nDone", "except"),
]
S["javascript"] = [
    (r'''// My first program
console.log("Hello, CodeMaster!");''', "Hello, CodeMaster!", "console"),
    (r'''const name = "Ada";
let age = 36;
console.log(name + " is " + age);''', "Ada is 36", "let"),
    (r'''const a = 17;
const b = 5;
console.log(a + b);
console.log(a % b);''', "22\n2", "%"),
    (r'''const n = 7;
if (n % 2 === 0) {
  console.log("even");
} else {
  console.log("odd");
}''', "odd", "else"),
    (r'''let total = 0;
for (let i = 1; i < 5; i++) {
  total += i;
}
console.log(total);''', "10", "for"),
    (r'''function square(x) {
  return x * x;
}
console.log(square(6));''', "36", "return"),
    (r'''const fruits = ["apple", "banana", "cherry"];
fruits.push("date");
console.log(fruits.length);
console.log(fruits[1]);''', "4\nbanana", "push"),
    (r'''class Dog {
  constructor(name) {
    this.name = name;
  }
  speak() {
    return this.name + " says woof";
  }
}
console.log(new Dog("Rex").speak());''', "Rex says woof", "constructor"),
    (r'''try {
  JSON.parse("{bad json");
} catch (e) {
  console.log("Not valid JSON");
} finally {
  console.log("Done");
}''', "Not valid JSON\nDone", "catch"),
]
S["java"] = [
    (r'''public class Main {
    public static void main(String[] args) {
        System.out.println("Hello, CodeMaster!");
    }
}''', "Hello, CodeMaster!", "println"),
    (r'''public class Main {
    public static void main(String[] args) {
        String name = "Ada";
        int age = 36;
        System.out.println(name + " is " + age);
    }
}''', "Ada is 36", "int"),
    (r'''public class Main {
    public static void main(String[] args) {
        int a = 17;
        int b = 5;
        System.out.println(a + b);
        System.out.println(a % b);
    }
}''', "22\n2", "%"),
    (r'''public class Main {
    public static void main(String[] args) {
        int n = 7;
        if (n % 2 == 0) {
            System.out.println("even");
        } else {
            System.out.println("odd");
        }
    }
}''', "odd", "else"),
    (r'''public class Main {
    public static void main(String[] args) {
        int total = 0;
        for (int i = 1; i < 5; i++) {
            total += i;
        }
        System.out.println(total);
    }
}''', "10", "for"),
    (r'''public class Main {
    static int square(int x) {
        return x * x;
    }

    public static void main(String[] args) {
        System.out.println(square(6));
    }
}''', "36", "return"),
    (r'''import java.util.ArrayList;

public class Main {
    public static void main(String[] args) {
        ArrayList<String> fruits = new ArrayList<>();
        fruits.add("apple");
        fruits.add("banana");
        fruits.add("cherry");
        fruits.add("date");
        System.out.println(fruits.size());
        System.out.println(fruits.get(1));
    }
}''', "4\nbanana", "add"),
    (r'''public class Main {
    static class Dog {
        String name;

        Dog(String name) {
            this.name = name;
        }

        String speak() {
            return name + " says woof";
        }
    }

    public static void main(String[] args) {
        System.out.println(new Dog("Rex").speak());
    }
}''', "Rex says woof", "this"),
    (r'''public class Main {
    public static void main(String[] args) {
        try {
            Integer.parseInt("abc");
        } catch (NumberFormatException e) {
            System.out.println("Not a number");
        } finally {
            System.out.println("Done");
        }
    }
}''', "Not a number\nDone", "catch"),
]
S["cpp"] = [
    (r'''#include <iostream>

int main() {
    std::cout << "Hello, CodeMaster!" << std::endl;
    return 0;
}''', "Hello, CodeMaster!", "cout"),
    (r'''#include <iostream>
#include <string>

int main() {
    std::string name = "Ada";
    int age = 36;
    std::cout << name << " is " << age << std::endl;
    return 0;
}''', "Ada is 36", "age"),
    (r'''#include <iostream>

int main() {
    int a = 17;
    int b = 5;
    std::cout << a + b << std::endl;
    std::cout << a % b << std::endl;
    return 0;
}''', "22\n2", "%"),
    (r'''#include <iostream>

int main() {
    int n = 7;
    if (n % 2 == 0) {
        std::cout << "even" << std::endl;
    } else {
        std::cout << "odd" << std::endl;
    }
    return 0;
}''', "odd", "else"),
    (r'''#include <iostream>

int main() {
    int total = 0;
    for (int i = 1; i < 5; i++) {
        total += i;
    }
    std::cout << total << std::endl;
    return 0;
}''', "10", "for"),
    (r'''#include <iostream>

int square(int x) {
    return x * x;
}

int main() {
    std::cout << square(6) << std::endl;
    return 0;
}''', "36", "return"),
    (r'''#include <iostream>
#include <string>
#include <vector>

int main() {
    std::vector<std::string> fruits = {"apple", "banana", "cherry"};
    fruits.push_back("date");
    std::cout << fruits.size() << std::endl;
    std::cout << fruits[1] << std::endl;
    return 0;
}''', "4\nbanana", "push_back"),
    (r'''#include <iostream>
#include <string>

class Dog {
public:
    std::string name;
    Dog(std::string n) : name(n) {}
    std::string speak() { return name + " says woof"; }
};

int main() {
    Dog d("Rex");
    std::cout << d.speak() << std::endl;
    return 0;
}''', "Rex says woof", "class"),
    (r'''#include <iostream>
#include <stdexcept>

int main() {
    try {
        throw std::runtime_error("boom");
    } catch (const std::exception& e) {
        std::cout << "Caught: " << e.what() << std::endl;
    }
    std::cout << "Done" << std::endl;
    return 0;
}''', "Caught: boom\nDone", "catch"),
]
S["kotlin"] = [
    (r'''fun main() {
    println("Hello, CodeMaster!")
}''', "Hello, CodeMaster!", "println"),
    (r'''fun main() {
    val name = "Ada"
    var age = 36
    println("$name is $age")
}''', "Ada is 36", "var"),
    (r'''fun main() {
    val a = 17
    val b = 5
    println(a + b)
    println(a % b)
}''', "22\n2", "%"),
    (r'''fun main() {
    val n = 7
    if (n % 2 == 0) {
        println("even")
    } else {
        println("odd")
    }
}''', "odd", "else"),
    (r'''fun main() {
    var total = 0
    for (i in 1..4) {
        total += i
    }
    println(total)
}''', "10", "for"),
    (r'''fun square(x: Int): Int {
    return x * x
}

fun main() {
    println(square(6))
}''', "36", "return"),
    (r'''fun main() {
    val fruits = mutableListOf("apple", "banana", "cherry")
    fruits.add("date")
    println(fruits.size)
    println(fruits[1])
}''', "4\nbanana", "add"),
    (r'''class Dog(val name: String) {
    fun speak(): String {
        return "$name says woof"
    }
}

fun main() {
    println(Dog("Rex").speak())
}''', "Rex says woof", "class"),
    (r'''fun main() {
    try {
        "abc".toInt()
    } catch (e: NumberFormatException) {
        println("Not a number")
    } finally {
        println("Done")
    }
}''', "Not a number\nDone", "catch"),
]
S["php"] = [
    (r'''<?php
// My first program
echo "Hello, CodeMaster!\n";''', "Hello, CodeMaster!", "echo"),
    (r'''<?php
$name = "Ada";
$age = 36;
echo "$name is $age\n";''', "Ada is 36", "echo"),
    (r'''<?php
$a = 17;
$b = 5;
echo $a + $b, "\n";
echo $a % $b, "\n";''', "22\n2", "%"),
    (r'''<?php
$n = 7;
if ($n % 2 == 0) {
    echo "even\n";
} else {
    echo "odd\n";
}''', "odd", "else"),
    (r'''<?php
$total = 0;
for ($i = 1; $i < 5; $i++) {
    $total += $i;
}
echo $total, "\n";''', "10", "for"),
    (r'''<?php
function square($x) {
    return $x * $x;
}
echo square(6), "\n";''', "36", "return"),
    (r'''<?php
$fruits = ["apple", "banana", "cherry"];
$fruits[] = "date";
echo count($fruits), "\n";
echo $fruits[1], "\n";''', "4\nbanana", "count"),
    (r'''<?php
class Dog {
    public $name;
    function __construct($name) {
        $this->name = $name;
    }
    function speak() {
        return $this->name . " says woof";
    }
}
$d = new Dog("Rex");
echo $d->speak(), "\n";''', "Rex says woof", "class"),
    (r'''<?php
try {
    throw new Exception("boom");
} catch (Exception $e) {
    echo "Caught: ", $e->getMessage(), "\n";
} finally {
    echo "Done\n";
}''', "Caught: boom\nDone", "catch"),
]
SNIPPETS = S
