import cppIcon from '../assets/images/cpp.png';
import javaIcon from '../assets/images/java.png';
import jsIcon from '../assets/images/javascript.png';
import kotlinIcon from '../assets/images/kotlin.png';
import pythonIcon from '../assets/images/python.png';

export const LANG_ICONS = { python: pythonIcon, javascript: jsIcon, java: javaIcon, cpp: cppIcon, kotlin: kotlinIcon };
export const LEVELS = ['Beginner', 'Intermediate', 'Advanced'];
export const LANGUAGES = [
  { key: 'python', label: 'Python' }, { key: 'javascript', label: 'JavaScript' }, { key: 'java', label: 'Java' },
  { key: 'cpp', label: 'C++' }, { key: 'kotlin', label: 'Kotlin' }, { key: 'php', label: 'PHP' },
];
export const EXERCISE_TYPES = {
  complete_code: 'Complete the Code', predict_output: 'Predict Output', write_code: 'Write Your Own Code', spot_error: 'Spot the Error',
  explain_code: 'Explain the Code', identify_error: 'Identify Error', mcq: 'Multiple Choice Question', true_false: 'True or False', match: 'Match the Following',
};
export const STARTERS = {
  python: 'print("Hello, CodeMaster!")\n',
  javascript: 'console.log("Hello, CodeMaster!");\n',
  java: 'public class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello, CodeMaster!");\n    }\n}\n',
  cpp: '#include <iostream>\n\nint main() {\n    std::cout << "Hello, CodeMaster!" << std::endl;\n    return 0;\n}\n',
  kotlin: 'fun main() {\n    println("Hello, CodeMaster!")\n}\n',
  php: '<?php\necho "Hello, CodeMaster!\\n";\n',
};
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) : '');
export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
